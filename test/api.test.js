process.env.DATABASE_URL ||= "postgresql://postgres:password@localhost:5432/knowledgehub?schema=public";
process.env.JWT_SECRET ||= "api-test-secret-that-is-long-enough-to-pass";

const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");

test("health endpoint reports readiness", async () => {
  const response = await request(app).get("/health");
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: "ok" });
});

test("answer creation requires the shared JWT authentication middleware", async () => {
  const response = await request(app)
    .post("/api/v1/questions/c1fd7ec6-67ab-4c3a-9c2c-c2e339490120/answers")
    .send({ content: "An answer" });
  assert.equal(response.status, 401);
});

test("OpenAPI document is served", async () => {
  const response = await request(app).get("/openapi.json");
  assert.equal(response.status, 200);
  assert.ok(response.body.paths["/auth/register"]);
  assert.ok(response.body.paths["/users/profile"]);
  assert.ok(response.body.paths["/tags"]);
  assert.ok(response.body.paths["/answers/{answerId}/accept"]);
  assert.ok(response.body.paths["/admin/reports"]);
});

test("protected auth, user, and question write endpoints require JWT", async () => {
  const meRes = await request(app).get("/api/v1/auth/me");
  assert.equal(meRes.status, 401);

  const profileRes = await request(app).get("/api/v1/users/profile");
  assert.equal(profileRes.status, 401);

  const createQuestionRes = await request(app)
    .post("/api/v1/questions")
    .send({ title: "Test question", description: "Detailed description here", tags: ["nodejs"] });
  assert.equal(createQuestionRes.status, 401);
});

test("legacy unversioned /api/auth and /api/users prefixes are not mounted", async () => {
  const authRes = await request(app).post("/api/auth/login").send({});
  const usersRes = await request(app).get("/api/users/profile");
  assert.equal(authRes.status, 404);
  assert.equal(usersRes.status, 404);
});
