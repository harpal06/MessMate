const crypto = require("crypto");
const db = require("../config/db");
const { validateCreatePollInput } = require("../utils/validators");

async function fetchPollsWithStats(userId, pollIdFilter = null) {
  const params = [userId];
  let whereClause = "";
  if (pollIdFilter) {
    params.push(pollIdFilter);
    whereClause = "WHERE p.id = $2";
  }

  const pollsRes = await db.query(
    `SELECT p.id, p.title, p.description, p.category,
            COALESCE(u.full_name, 'Hostel Admin') AS created_by_name,
            p.expires_at, p.is_active, p.created_at,
            uv.option_id AS user_vote_option_id
     FROM polls p
     LEFT JOIN users u ON u.id = p.created_by
     LEFT JOIN poll_votes uv ON uv.poll_id = p.id AND uv.student_id = $1
     ${whereClause}
     ORDER BY p.created_at DESC`,
    params
  );

  if (pollsRes.rowCount === 0) {
    return [];
  }

  const pollIds = pollsRes.rows.map((p) => p.id);
  const optionsRes = await db.query(
    `SELECT po.id, po.poll_id, po.option_text, po.sort_order,
            COUNT(pv.id)::int AS votes
     FROM poll_options po
     LEFT JOIN poll_votes pv ON pv.option_id = po.id
     WHERE po.poll_id = ANY($1::varchar[])
     GROUP BY po.id, po.poll_id, po.option_text, po.sort_order
     ORDER BY po.sort_order ASC, po.id ASC`,
    [pollIds]
  );

  const optionsByPoll = new Map();
  for (const opt of optionsRes.rows) {
    if (!optionsByPoll.has(opt.poll_id)) {
      optionsByPoll.set(opt.poll_id, []);
    }
    optionsByPoll.get(opt.poll_id).push({
      id: opt.id,
      text: opt.option_text,
      votes: opt.votes
    });
  }

  const nowMs = Date.now();
  return pollsRes.rows.map((p) => {
    const options = optionsByPoll.get(p.id) || [];
    const totalVotes = options.reduce((sum, o) => sum + o.votes, 0);
    const isExpired = new Date(p.expires_at).getTime() <= nowMs;
    const status = p.is_active && !isExpired ? "active" : "closed";

    return {
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category,
      createdBy: p.created_by_name,
      createdAt: p.created_at,
      expiresAt: p.expires_at,
      isActive: p.is_active,
      isExpired,
      status,
      totalVotes,
      userVoteOptionId: p.user_vote_option_id || null,
      options
    };
  });
}

async function listPolls(req, res, next) {
  try {
    const polls = await fetchPollsWithStats(req.user.id);
    return res.json({ polls });
  } catch (err) {
    return next(err);
  }
}

async function voteInPoll(req, res, next) {
  try {
    const pollId = req.params.id;
    const optionId = typeof req.body?.optionId === "string" ? req.body.optionId.trim() : "";

    if (!optionId) {
      return res.status(400).json({ error: "optionId is required." });
    }

    const pollRes = await db.query(
      "SELECT id, is_active, expires_at FROM polls WHERE id = $1",
      [pollId]
    );
    if (pollRes.rowCount === 0) {
      return res.status(404).json({ error: "Poll not found." });
    }

    const poll = pollRes.rows[0];
    if (!poll.is_active || new Date(poll.expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ error: "This poll is closed or has expired." });
    }

    const optRes = await db.query(
      "SELECT id FROM poll_options WHERE id = $1 AND poll_id = $2",
      [optionId, pollId]
    );
    if (optRes.rowCount === 0) {
      return res.status(400).json({ error: "Selected option does not belong to this poll." });
    }

    await db.query(
      `INSERT INTO poll_votes (poll_id, option_id, student_id)
       VALUES ($1, $2, $3)`,
      [pollId, optionId, req.user.id]
    );

    const [updatedPoll] = await fetchPollsWithStats(req.user.id, pollId);
    return res.status(201).json({ poll: updatedPoll });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "You have already voted in this poll." });
    }
    return next(err);
  }
}

async function createPoll(req, res, next) {
  const check = validateCreatePollInput(req.body);
  if (!check.valid) {
    return res.status(400).json({ error: check.error });
  }

  const { title, description, category, options, expiresAt } = check.value;
  const pollId = `POLL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const client = await db.getClient();
  try {
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO polls (id, title, description, category, created_by, expires_at, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)`,
      [pollId, title, description, category, req.user.id, expiresAt]
    );

    for (let i = 0; i < options.length; i++) {
      const optId = `${pollId}-OPT-${i + 1}`;
      await client.query(
        `INSERT INTO poll_options (id, poll_id, option_text, sort_order)
         VALUES ($1, $2, $3, $4)`,
        [optId, pollId, options[i], i + 1]
      );
    }

    await client.query("COMMIT");

    const [createdPoll] = await fetchPollsWithStats(req.user.id, pollId);
    return res.status(201).json({ poll: createdPoll });
  } catch (err) {
    await client.query("ROLLBACK");
    return next(err);
  } finally {
    client.release();
  }
}

async function togglePollStatus(req, res, next) {
  try {
    const pollId = req.params.id;
    const pollRes = await db.query(
      "SELECT id, is_active, expires_at FROM polls WHERE id = $1",
      [pollId]
    );
    if (pollRes.rowCount === 0) {
      return res.status(404).json({ error: "Poll not found." });
    }

    const current = pollRes.rows[0];
    const targetActive =
      typeof req.body?.isActive === "boolean" ? req.body.isActive : !current.is_active;

    let nextExpiresAt = current.expires_at;
    if (targetActive && new Date(current.expires_at).getTime() <= Date.now()) {
      if (req.body?.expiresAt) {
        const parsed = new Date(req.body.expiresAt);
        if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
          return res.status(400).json({ error: "Provided expiresAt must be a valid future date." });
        }
        nextExpiresAt = parsed.toISOString();
      } else {
        nextExpiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
      }
    }

    await db.query(
      "UPDATE polls SET is_active = $1, expires_at = $2 WHERE id = $3",
      [targetActive, nextExpiresAt, pollId]
    );

    const [updatedPoll] = await fetchPollsWithStats(req.user.id, pollId);
    return res.json({ poll: updatedPoll });
  } catch (err) {
    return next(err);
  }
}

async function deletePoll(req, res, next) {
  try {
    const result = await db.query("DELETE FROM polls WHERE id = $1 RETURNING id", [req.params.id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Poll not found." });
    }
    return res.json({ message: "Poll deleted successfully.", id: req.params.id });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPolls,
  voteInPoll,
  createPoll,
  togglePollStatus,
  deletePoll
};
