/**
 * MessMate End-to-End Integration Test Suite
 * Runs against Express app + PostgreSQL using Node's built-in test runner (`node --test`).
 */

process.env.NODE_ENV = "test";
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const { app } = require("../server");
const { pool, query } = require("../config/db");
const { runMigrations } = require("../db/migrate");
const { seedDatabase } = require("../db/seed");
const { getHostelDateString } = require("../utils/date");

let server;
let baseUrl;

const ADMIN_USERNAME = "warden";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "Admin@Hostel6!2026";
const STUDENT_1_USERNAME = "disha";
const STUDENT_2_USERNAME = "meera";
const STUDENT_PASSWORD = process.env.SEED_STUDENT_PASSWORD || "Student@Hostel6!2026";

async function apiRequest(path, { method = "GET", token = null, body = null } = {}) {
  const headers = {};
  if (body !== null) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined
  });

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await res.json() : await res.text();
  return { status: res.status, headers: res.headers, data };
}

describe("MessMate Full-Stack API & PostgreSQL Integration Tests", () => {
  let adminToken;
  let student1Token;
  let student2Token;

  before(async () => {
    await runMigrations();
    await seedDatabase();

    server = http.createServer(app);
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  });

  it("1. Health & meta endpoints respond with DB status and real student count", async () => {
    const health = await apiRequest("/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.status, "ok");
    assert.equal(health.data.database, "connected");

    const meta = await apiRequest("/meta");
    assert.equal(meta.status, 200);
    assert.ok(meta.data.totalStudents >= 4);
  });

  it("2. Authentication: rejects invalid passwords, enforces role tabs, issues JWT, and revokes on logout", async () => {
    const badLogin = await apiRequest("/auth/login", {
      method: "POST",
      body: { username: STUDENT_1_USERNAME, password: "wrong_password", role: "student" }
    });
    assert.equal(badLogin.status, 401);

    const wrongRole = await apiRequest("/auth/login", {
      method: "POST",
      body: { username: STUDENT_1_USERNAME, password: STUDENT_PASSWORD, role: "admin" }
    });
    assert.equal(wrongRole.status, 403);

    const adminLogin = await apiRequest("/auth/login", {
      method: "POST",
      body: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD, role: "admin" }
    });
    assert.equal(adminLogin.status, 200);
    assert.ok(adminLogin.data.token);
    assert.equal(adminLogin.data.user.role, "admin");
    adminToken = adminLogin.data.token;

    const s1Login = await apiRequest("/auth/login", {
      method: "POST",
      body: { username: STUDENT_1_USERNAME, password: STUDENT_PASSWORD, role: "student" }
    });
    assert.equal(s1Login.status, 200);
    student1Token = s1Login.data.token;

    const s2Login = await apiRequest("/auth/login", {
      method: "POST",
      body: { username: STUDENT_2_USERNAME, password: STUDENT_PASSWORD, role: "student" }
    });
    assert.equal(s2Login.status, 200);
    student2Token = s2Login.data.token;

    // Logout revocation test using temporary token
    const tempLogin = await apiRequest("/auth/login", {
      method: "POST",
      body: { username: STUDENT_1_USERNAME, password: STUDENT_PASSWORD, role: "student" }
    });
    const tempToken = tempLogin.data.token;

    const meBefore = await apiRequest("/auth/me", { token: tempToken });
    assert.equal(meBefore.status, 200);

    const logoutRes = await apiRequest("/auth/logout", { method: "POST", token: tempToken });
    assert.equal(logoutRes.status, 200);

    const meAfter = await apiRequest("/auth/me", { token: tempToken });
    assert.equal(meAfter.status, 401);
  });

  it("3. RBAC: blocks students from admin routes and blocks unauthenticated requests", async () => {
    const unauth = await apiRequest("/menu/weekly");
    assert.equal(unauth.status, 401);

    const studentAnalytics = await apiRequest("/analytics", { token: student1Token });
    assert.equal(studentAnalytics.status, 403);

    const studentCreateUser = await apiRequest("/users/students", {
      method: "POST",
      token: student1Token,
      body: {
        username: "unauth_stu",
        password: "Password123",
        fullName: "Test",
        rollNumber: "XX99",
        email: "unauth@campus.edu",
        roomNumber: "101"
      }
    });
    assert.equal(studentCreateUser.status, 403);

    const studentMenuEdit = await apiRequest("/menu/Monday/lunch", {
      method: "PUT",
      token: student1Token,
      body: { items: ["Hacked Menu"] }
    });
    assert.equal(studentMenuEdit.status, 403);
  });

  it("4. Admin student provisioning: creates new student, rejects duplicate, allows login", async () => {
    const uniq = Date.now().toString().slice(-6);
    const username = `teststu_${uniq}`;
    const createRes = await apiRequest("/users/students", {
      method: "POST",
      token: adminToken,
      body: {
        username,
        password: "TempPass@123",
        fullName: "Test Student",
        rollNumber: `TS${uniq}`,
        email: `${username}@campus.edu`,
        roomNumber: "6401"
      }
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.student.username, username);

    const dupRes = await apiRequest("/users/students", {
      method: "POST",
      token: adminToken,
      body: {
        username,
        password: "TempPass@123",
        fullName: "Duplicate",
        rollNumber: `TS${uniq}`,
        email: `${username}@campus.edu`,
        roomNumber: "6402"
      }
    });
    assert.equal(dupRes.status, 409);

    const loginRes = await apiRequest("/auth/login", {
      method: "POST",
      body: { username, password: "TempPass@123", role: "student" }
    });
    assert.equal(loginRes.status, 200);

    // Clean up test user
    await query("DELETE FROM users WHERE username = $1", [username]);
  });

  it("5. Menu management: admin updates menu and student fetches updated items", async () => {
    const newItems = ["Jeera Rice", "Dal Makhani", "Tandoori Roti", "Gulab Jamun"];
    const updateRes = await apiRequest("/menu/Monday/lunch", {
      method: "PUT",
      token: adminToken,
      body: { items: newItems, specialTag: "Integration Feast" }
    });
    assert.equal(updateRes.status, 200);
    assert.deepEqual(updateRes.data.items, newItems);

    const studentMenu = await apiRequest("/menu/weekly", { token: student1Token });
    assert.equal(studentMenu.status, 200);
    assert.deepEqual(studentMenu.data.weeklyMenu.Monday.lunch.items, newItems);
    assert.equal(studentMenu.data.weeklyMenu.Monday.lunch.specialTag, "Integration Feast");
  });

  it("6. Multi-student attendance & date rule: updates today's headcount, blocks past dates", async () => {
    const today = getHostelDateString();

    const pastRes = await apiRequest("/attendance/toggle", {
      method: "POST",
      token: student1Token,
      body: { date: "2020-01-01", mealType: "lunch", status: "opted_out" }
    });
    assert.equal(pastRes.status, 400);

    const optOut1 = await apiRequest("/attendance/toggle", {
      method: "POST",
      token: student1Token,
      body: { date: today, mealType: "dinner", status: "opted_out" }
    });
    assert.equal(optOut1.status, 200);

    const optOut2 = await apiRequest("/attendance/toggle", {
      method: "POST",
      token: student2Token,
      body: { date: today, mealType: "dinner", status: "opted_out" }
    });
    assert.equal(optOut2.status, 200);

    const summary = await apiRequest(`/attendance/summary?date=${today}`, { token: adminToken });
    assert.equal(summary.status, 200);
    assert.ok(summary.data.summary.dinner.optedOut >= 2);
    assert.equal(
      summary.data.summary.dinner.attended,
      summary.data.totalStudents - summary.data.summary.dinner.optedOut
    );
  });

  it("7. Polls: creates poll, records single vote, blocks duplicate votes & closed polls", async () => {
    const createRes = await apiRequest("/polls", {
      method: "POST",
      token: adminToken,
      body: {
        title: "Test Weekend Dessert",
        description: "Pick one dessert for Sunday dinner.",
        category: "Special Menu",
        options: ["Rasmalai", "Ice Cream"]
      }
    });
    assert.equal(createRes.status, 201);
    const poll = createRes.data.poll;
    const opt1 = poll.options[0].id;

    // First vote succeeds
    const vote1 = await apiRequest(`/polls/${poll.id}/vote`, {
      method: "POST",
      token: student1Token,
      body: { optionId: opt1 }
    });
    assert.equal(vote1.status, 201);
    assert.equal(vote1.data.poll.totalVotes, 1);

    // Duplicate vote by same student is blocked
    const dupVote = await apiRequest(`/polls/${poll.id}/vote`, {
      method: "POST",
      token: student1Token,
      body: { optionId: poll.options[1].id }
    });
    assert.equal(dupVote.status, 409);

    // Admin closes poll
    const closeRes = await apiRequest(`/polls/${poll.id}/status`, {
      method: "PATCH",
      token: adminToken
    });
    assert.equal(closeRes.status, 200);
    assert.equal(closeRes.data.poll.status, "closed");

    // Student 2 cannot vote in closed poll
    const closedVote = await apiRequest(`/polls/${poll.id}/vote`, {
      method: "POST",
      token: student2Token,
      body: { optionId: opt1 }
    });
    assert.equal(closedVote.status, 400);

    // Cleanup poll
    const delRes = await apiRequest(`/polls/${poll.id}`, {
      method: "DELETE",
      token: adminToken
    });
    assert.equal(delRes.status, 200);
  });

  it("8. Meal ratings: validates bounds, stores 4-factor rating, blocks duplicate for same meal/date", async () => {
    const invalidRes = await apiRequest("/ratings", {
      method: "POST",
      token: student1Token,
      body: {
        date: getHostelDateString(),
        mealType: "snacks",
        scores: { taste: 6, hygiene: 5, quantity: 4, service: 4 }
      }
    });
    assert.equal(invalidRes.status, 400);

    const today = getHostelDateString();
    // Ensure clean state for student1 snacks today
    await query(
      "DELETE FROM meal_ratings WHERE student_id = 'STU202488' AND rating_date = $1 AND meal_type = 'snacks'",
      [today]
    );

    const submitRes = await apiRequest("/ratings", {
      method: "POST",
      token: student1Token,
      body: {
        date: today,
        mealType: "snacks",
        scores: { taste: 5, hygiene: 4, quantity: 4, service: 5 },
        comment: "Crispy snacks and hot tea!"
      }
    });
    assert.equal(submitRes.status, 201);
    assert.equal(submitRes.data.rating.average, 4.5);

    const dupRating = await apiRequest("/ratings", {
      method: "POST",
      token: student1Token,
      body: {
        date: today,
        mealType: "snacks",
        scores: { taste: 3, hygiene: 3, quantity: 3, service: 3 }
      }
    });
    assert.equal(dupRating.status, 409);

    const recent = await apiRequest("/ratings/recent", { token: student2Token });
    assert.equal(recent.status, 200);
    assert.ok(recent.data.ratings.some((r) => r.id === submitRes.data.rating.id));

    await query("DELETE FROM meal_ratings WHERE id = $1", [submitRes.data.rating.id]);
  });

  it("9. Grievances & CSV Export: scopes student tickets privately, allows admin reply & CSV export", async () => {
    const createRes = await apiRequest("/feedback", {
      method: "POST",
      token: student1Token,
      body: {
        category: "Food Quality",
        priority: "High",
        subject: "Test Ticket - Dal Salt Level",
        message: "Evening dal was slightly salty today at counter 1."
      }
    });
    assert.equal(createRes.status, 201);
    const ticketId = createRes.data.grievance.id;

    // Student 1 sees their ticket; Student 2 does NOT see Student 1's private ticket
    const s1List = await apiRequest("/feedback", { token: student1Token });
    assert.ok(s1List.data.grievances.some((g) => g.id === ticketId));

    const s2List = await apiRequest("/feedback", { token: student2Token });
    assert.equal(s2List.data.grievances.some((g) => g.id === ticketId), false);

    // Admin resolves and replies
    const patchRes = await apiRequest(`/feedback/${ticketId}/status`, {
      method: "PATCH",
      token: adminToken,
      body: {
        status: "Resolved",
        adminResponse: "Chef adjusted salt measurement protocol."
      }
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.grievance.status, "Resolved");
    assert.ok(patchRes.data.grievance.resolvedAt);

    // CSV export
    const csvRes = await apiRequest("/feedback/export", { token: adminToken });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.headers.get("content-type").includes("text/csv"));
    assert.ok(csvRes.data.includes("Test Ticket - Dal Salt Level"));

    await query("DELETE FROM grievances WHERE id = $1", [ticketId]);
  });

  it("10. Admin analytics & unknown route error handling", async () => {
    const analytics = await apiRequest("/analytics", { token: adminToken });
    assert.equal(analytics.status, 200);
    assert.equal(typeof analytics.data.totalStudents, "number");
    assert.ok(Array.isArray(analytics.data.dailyRatingTrends));
    assert.equal(analytics.data.dailyRatingTrends.length, 7);

    const notFound = await apiRequest("/nonexistent-endpoint", { token: adminToken });
    assert.equal(notFound.status, 404);
  });
});
