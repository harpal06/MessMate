const crypto = require("crypto");
const db = require("../config/db");
const { validateCreateFeedbackInput, validateUpdateFeedbackInput } = require("../utils/validators");

function mapFeedbackRow(row) {
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    rollNo: row.roll_number,
    room: row.room_number,
    category: row.category,
    priority: row.priority,
    subject: row.subject,
    message: row.message,
    status: row.status,
    adminResponse: row.admin_response || null,
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function listFeedback(req, res, next) {
  try {
    const isAdmin = req.user.role === "admin";
    const result = await db.query(
      `SELECT g.id, g.student_id, u.full_name AS student_name, u.roll_number, u.room_number,
              g.category, g.priority, g.subject, g.message, g.status,
              g.admin_response, g.resolved_at, g.created_at, g.updated_at
       FROM grievances g
       JOIN users u ON u.id = g.student_id
       ${isAdmin ? "" : "WHERE g.student_id = $1"}
       ORDER BY g.created_at DESC`,
      isAdmin ? [] : [req.user.id]
    );

    return res.json({ grievances: result.rows.map(mapFeedbackRow) });
  } catch (err) {
    return next(err);
  }
}

async function createFeedback(req, res, next) {
  try {
    const check = validateCreateFeedbackInput(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { category, priority, subject, message } = check.value;
    const id = `FB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const result = await db.query(
      `INSERT INTO grievances (id, student_id, category, priority, subject, message, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'Open')
       RETURNING id, student_id, category, priority, subject, message, status,
                 admin_response, resolved_at, created_at, updated_at`,
      [id, req.user.id, category, priority, subject, message]
    );

    const row = result.rows[0];
    return res.status(201).json({
      grievance: mapFeedbackRow({
        ...row,
        student_name: req.user.name,
        roll_number: req.user.rollNo,
        room_number: req.user.room
      })
    });
  } catch (err) {
    return next(err);
  }
}

async function updateFeedbackStatus(req, res, next) {
  try {
    const check = validateUpdateFeedbackInput(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const existingRes = await db.query(
      `SELECT g.*, u.full_name AS student_name, u.roll_number, u.room_number
       FROM grievances g
       JOIN users u ON u.id = g.student_id
       WHERE g.id = $1`,
      [req.params.id]
    );

    if (existingRes.rowCount === 0) {
      return res.status(404).json({ error: "Grievance ticket not found." });
    }

    const current = existingRes.rows[0];
    const nextStatus = check.value.status || current.status;
    const nextResponse =
      check.value.adminResponse !== undefined ? check.value.adminResponse : current.admin_response;

    let nextResolvedAt = current.resolved_at;
    if (nextStatus === "Resolved" && current.status !== "Resolved") {
      nextResolvedAt = new Date().toISOString();
    } else if (nextStatus !== "Resolved") {
      nextResolvedAt = null;
    }

    const updateRes = await db.query(
      `UPDATE grievances
       SET status = $1,
           admin_response = $2,
           resolved_at = $3,
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, student_id, category, priority, subject, message, status,
                 admin_response, resolved_at, created_at, updated_at`,
      [nextStatus, nextResponse, nextResolvedAt, req.params.id]
    );

    const updated = updateRes.rows[0];
    return res.json({
      grievance: mapFeedbackRow({
        ...updated,
        student_name: current.student_name,
        roll_number: current.roll_number,
        room_number: current.room_number
      })
    });
  } catch (err) {
    return next(err);
  }
}

function escapeCsvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  // Neutralize spreadsheet formula injection characters
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

async function exportFeedbackCsv(req, res, next) {
  try {
    const result = await db.query(
      `SELECT g.id, g.student_id, u.full_name AS student_name, u.roll_number, u.room_number,
              g.category, g.priority, g.subject, g.message, g.status,
              g.admin_response, g.created_at, g.resolved_at
       FROM grievances g
       JOIN users u ON u.id = g.student_id
       ORDER BY g.created_at DESC`
    );

    const headers = [
      "id",
      "studentId",
      "studentName",
      "rollNo",
      "room",
      "category",
      "priority",
      "subject",
      "message",
      "status",
      "adminResponse",
      "createdAt",
      "resolvedAt"
    ];

    const rows = result.rows.map((r) => [
      r.id,
      r.student_id,
      r.student_name,
      r.roll_number,
      r.room_number,
      r.category,
      r.priority,
      r.subject,
      r.message,
      r.status,
      r.admin_response || "",
      r.created_at ? new Date(r.created_at).toISOString() : "",
      r.resolved_at ? new Date(r.resolved_at).toISOString() : ""
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((line) => line.map(escapeCsvCell).join(","))
    ];

    const csvBody = "\uFEFF" + csvLines.join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="MessMate_Grievances.csv"');
    return res.send(csvBody);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listFeedback,
  createFeedback,
  updateFeedbackStatus,
  exportFeedbackCsv
};
