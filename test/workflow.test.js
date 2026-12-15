
require("dotenv").config();

const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const prisma = require("../src/config/prisma");

const databaseName = new URL(process.env.DATABASE_URL).pathname.slice(1);

if (databaseName !== "knowledgehub_final_db") {
  throw new Error("Integration tests must use knowledgehub_final_db");
}

const app = require("../src/app");
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const firstUser = {
  name: "Integration User One",
  email: `integration-one-${suffix}@example.com`,
  password: "TestPassword123"
};

const secondUser = {
  name: "Integration User Two",
  email: `integration-two-${suffix}@example.com`,
  password: "TestPassword123"
};

test("complete KnowledgeHub API workflow", async () => {
  try {
    const firstRegister = await request(app)
      .post("/api/v1/auth/register")
      .send(firstUser);

    assert.equal(firstRegister.status, 201);
    assert.ok(firstRegister.body.data.token);

    const secondRegister = await request(app)
      .post("/api/v1/auth/register")
      .send(secondUser);

    assert.equal(secondRegister.status, 201);

    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: firstUser.email,
        password: firstUser.password
      });

    assert.equal(login.status, 200);
    const firstToken = login.body.data.token;
    const secondToken = secondRegister.body.data.token;

    assert.ok(firstToken);
    assert.ok(secondToken);

    const question = await request(app)
      .post("/api/v1/questions")
      .set("Authorization", `Bearer ${firstToken}`)
      .send({
        title: "How does Node.js work?",
        description: "I want to understand the Node.js runtime and event loop.",
        tags: ["nodejs", "backend"]
      });

    assert.equal(question.status, 201);
    const questionId = question.body.data.id;
    assert.ok(questionId);

    const answer = await request(app)
      .post(`/api/v1/questions/${questionId}/answers`)
      .set("Authorization", `Bearer ${secondToken}`)
      .send({ content: "Node.js uses an event-driven, non-blocking architecture." });

    assert.equal(answer.status, 201);
    const answerId = answer.body.data.id;
    assert.ok(answerId);

    const comment = await request(app)
      .post(`/api/v1/questions/${questionId}/comments`)
      .set("Authorization", `Bearer ${secondToken}`)
      .send({ content: "This is a useful question." });

    assert.equal(comment.status, 201);

    const vote = await request(app)
      .post(`/api/v1/questions/${questionId}/vote`)
      .set("Authorization", `Bearer ${secondToken}`)
      .send({ voteType: "UPVOTE" });

    assert.equal(vote.status, 200);

    const report = await request(app)
      .post("/api/v1/reports")
      .set("Authorization", `Bearer ${secondToken}`)
      .send({
        questionId,
        reason: "Testing the report workflow."
      });

    assert.equal(report.status, 201);

    const answers = await request(app)
      .get(`/api/v1/questions/${questionId}/answers`);

    assert.equal(answers.status, 200);
    assert.ok(answers.body.data.some((item) => item.id === answerId));

    const comments = await request(app)
      .get(`/api/v1/questions/${questionId}/comments`);

    assert.equal(comments.status, 200);
    assert.ok(comments.body.data.length > 0);

    console.log("Registration, login, questions, answers, comments, votes, and reports passed.");
  } finally {
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [firstUser.email, secondUser.email]
        }
      }
    });
  }
});
