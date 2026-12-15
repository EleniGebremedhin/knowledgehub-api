process.env.DATABASE_URL ||= "postgresql://postgres:password@localhost:5432/knowledgehub?schema=public";
process.env.JWT_SECRET ||= "unit-test-secret-that-is-long-enough-to-pass";

const test = require("node:test");
const assert = require("node:assert/strict");
const { paginationFromQuery, paginationMeta } = require("../src/utils/pagination");
const questionSchema = require("../src/validation/questions");
const voteSchema = require("../src/validation/votes");
const authSchema = require("../src/validation/auth");
const userSchema = require("../src/validation/users");
const { syncEvent } = require("../src/services/reputation.service");

test("pagination calculates offsets and response metadata", () => {
  assert.deepEqual(paginationFromQuery({ page: 3, limit: 10 }), { page: 3, limit: 10, skip: 20 });
  assert.deepEqual(paginationMeta(3, 10, 45), { page: 3, limit: 10, total: 45, totalPages: 5 });
});

test("question query accepts supported sorts and rejects invalid pagination", () => {
  const valid = questionSchema.list.safeParse({
    body: {}, params: {}, query: { page: "2", limit: "15", search: "jwt", sort: "popular" }
  });
  assert.equal(valid.success, true);
  assert.deepEqual(valid.data.query, { page: 2, limit: 15, search: "jwt", sort: "popular" });

  const invalid = questionSchema.list.safeParse({
    body: {}, params: {}, query: { page: "0", limit: "101", sort: "random" }
  });
  assert.equal(invalid.success, false);
});

test("vote request schema restricts vote types", () => {
  const valid = voteSchema.vote.safeParse({
    body: { voteType: "UPVOTE" }, params: { id: "c1fd7ec6-67ab-4c3a-9c2c-c2e339490120" }, query: {}
  });
  const invalid = voteSchema.vote.safeParse({
    body: { voteType: "LIKE" }, params: { id: "c1fd7ec6-67ab-4c3a-9c2c-c2e339490120" }, query: {}
  });
  assert.equal(valid.success, true);
  assert.equal(invalid.success, false);
});

test("reputation ledger is idempotent and adjusts points when a vote changes", async () => {
  let event = null;
  const scores = new Map();
  const tx = {
    reputationEvent: {
      findUnique: async () => event,
      createMany: async ({ data }) => {
        if (event) return { count: 0 };
        event = { id: "event-1", ...data[0] };
        return { count: 1 };
      },
      update: async ({ data }) => {
        event = { ...event, ...data };
        return event;
      }
    },
    user: {
      update: async ({ where, data }) => {
        scores.set(where.id, (scores.get(where.id) || 0) + data.reputation.increment);
      }
    }
  };

  await syncEvent(tx, "vote:123", "user-1", 2);
  await syncEvent(tx, "vote:123", "user-1", 2);
  await syncEvent(tx, "vote:123", "user-1", -1);

  assert.equal(scores.get("user-1"), -1);
  assert.equal(event.points, -1);
});

test("reassigning an acceptance event transfers reputation to the new answer owner", async () => {
  const event = { id: "event-2", sourceKey: "accepted:question-1", userId: "old-owner", points: 15 };
  const changes = [];
  const tx = {
    reputationEvent: {
      findUnique: async () => event,
      update: async ({ data }) => Object.assign(event, data)
    },
    user: {
      update: async ({ where, data }) => {
        const change = data.reputation.increment === undefined
          ? -data.reputation.decrement
          : data.reputation.increment;
        changes.push([where.id, change]);
      }
    }
  };

  await syncEvent(tx, "accepted:question-1", "new-owner", 15);

  assert.deepEqual(changes, [["old-owner", -15], ["new-owner", 15]]);
  assert.equal(event.userId, "new-owner");
});

test("answer and question reputation can be removed without double counting", async () => {
  const events = new Map();
  const scores = new Map();
  const tx = {
    reputationEvent: {
      findUnique: async ({ where }) => events.get(where.sourceKey) || null,
      createMany: async ({ data }) => {
        const item = data[0];
        events.set(item.sourceKey, { id: `event-${events.size + 1}`, ...item });
        return { count: 1 };
      },
      update: async ({ where, data }) => {
        const event = [...events.values()].find((item) => item.id === where.id);
        Object.assign(event, data);
        return event;
      }
    },
    user: {
      update: async ({ where, data }) => {
        const change = data.reputation.increment === undefined
          ? -data.reputation.decrement
          : data.reputation.increment;
        scores.set(where.id, (scores.get(where.id) || 0) + change);
      }
    }
  };

  await syncEvent(tx, "answer:answer-1", "user-1", 10);
  await syncEvent(tx, "answer:answer-1", null, 0);
  await syncEvent(tx, "question:question-1", "user-2", 5);
  await syncEvent(tx, "question:question-1", null, 0);

  assert.equal(scores.get("user-1"), 0);
  assert.equal(scores.get("user-2"), 0);
});

test("auth registration normalizes email and rejects short passwords", () => {
  const valid = authSchema.register.safeParse({
    body: { name: "Eleni", email: "  Eleni@Example.com ", password: "password123" },
    params: {},
    query: {}
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data.body.email, "eleni@example.com");

  const invalid = authSchema.register.safeParse({
    body: { name: "Eleni", email: "eleni@example.com", password: "short" },
    params: {},
    query: {}
  });
  assert.equal(invalid.success, false);
});

test("user profile update requires at least one field", () => {
  const empty = userSchema.updateProfile.safeParse({ body: {}, params: {}, query: {} });
  const valid = userSchema.updateProfile.safeParse({
    body: { bio: "Backend developer" },
    params: {},
    query: {}
  });
  assert.equal(empty.success, false);
  assert.equal(valid.success, true);
});

test("question creation normalizes and deduplicates tags", () => {
  const valid = questionSchema.create.safeParse({
    body: {
      title: "How does JWT work in Express?",
      description: "Looking for best practices on JWT middleware.",
      tags: ["NodeJS", "jwt", "nodejs"]
    },
    params: {},
    query: {}
  });
  assert.equal(valid.success, true);
  assert.deepEqual(valid.data.body.tags, ["nodejs", "jwt"]);
});
