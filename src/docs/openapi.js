const idParameter = (name) => ({
  name,
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" }
});

const jsonBody = (schema) => ({
  required: true,
  content: { "application/json": { schema } }
});

const response = (description) => ({ description });
const secured = (summary, parameters = [], successCode = 200) => ({
  summary,
  tags: ["Admin"],
  security: [{ bearerAuth: [] }],
  parameters,
  responses: {
    [successCode]: response("Request succeeded"),
    401: response("Authentication required"),
    403: response("Administrator role required")
  }
});

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "KnowledgeHub API",
    version: "1.0.0",
    description: "Question and answer platform API. Authenticate using Student A's JWT access token."
  },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" }
    },
    schemas: {
      AnswerInput: { type: "object", required: ["content"], properties: { content: { type: "string", minLength: 1, maxLength: 20000 } } },
      CommentInput: { type: "object", required: ["content"], properties: { content: { type: "string", minLength: 1, maxLength: 5000 } } },
      VoteInput: { type: "object", required: ["voteType"], properties: { voteType: { type: "string", enum: ["UPVOTE", "DOWNVOTE"] } } },
      Error: { type: "object", properties: { error: { type: "string" } } }
    }
  },
  tags: [
    { name: "Questions" }, { name: "Answers" }, { name: "Comments" }, { name: "Votes" },
    { name: "Reports" }, { name: "Admin" }
  ],
  paths: {
    "/questions": {
      get: {
        tags: ["Questions"],
        summary: "Search and list questions with pagination and sorting",
        parameters: [
          { name: "search", in: "query", schema: { type: "string" }, description: "Matches title or description" },
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 10 } },
          { name: "sort", in: "query", schema: { type: "string", enum: ["newest", "popular", "unanswered"], default: "newest" } }
        ],
        responses: { 200: response("Question data and pagination metadata") }
      }
    },
    "/questions/{id}": {
      get: {
        tags: ["Questions"], summary: "Get a question", parameters: [idParameter("id")],
        responses: { 200: response("Question found"), 404: response("Question not found") }
      }
    },
    "/questions/{id}/answers": {
      get: {
        tags: ["Answers"], summary: "List answers for a question", parameters: [idParameter("id")],
        responses: { 200: response("Answers found"), 404: response("Question not found") }
      },
      post: {
        tags: ["Answers"], summary: "Create an answer", security: [{ bearerAuth: [] }],
        parameters: [idParameter("id")], requestBody: jsonBody({ $ref: "#/components/schemas/AnswerInput" }),
        responses: { 201: response("Answer created"), 401: response("Authentication required"), 404: response("Question not found") }
      }
    },
    "/answers/{answerId}": {
      get: {
        tags: ["Answers"], summary: "Get an answer", parameters: [idParameter("answerId")],
        responses: { 200: response("Answer found"), 404: response("Answer not found") }
      },
      patch: {
        tags: ["Answers"], summary: "Edit your answer", security: [{ bearerAuth: [] }],
        parameters: [idParameter("answerId")], requestBody: jsonBody({ $ref: "#/components/schemas/AnswerInput" }),
        responses: { 200: response("Answer updated"), 403: response("Not the answer owner"), 404: response("Answer not found") }
      },
      delete: {
        tags: ["Answers"], summary: "Delete your answer", security: [{ bearerAuth: [] }],
        parameters: [idParameter("answerId")],
        responses: { 204: response("Answer deleted"), 403: response("Not the answer owner"), 404: response("Answer not found") }
      }
    },
    "/answers/{answerId}/accept": {
      patch: {
        tags: ["Answers"], summary: "Accept an answer to your question", security: [{ bearerAuth: [] }],
        parameters: [idParameter("answerId")],
        responses: { 200: response("Answer accepted; previous acceptance is moved"), 403: response("Not the question owner"), 404: response("Answer not found") }
      }
    },
    "/questions/{id}/comments": {
      get: {
        tags: ["Comments"], summary: "List comments on a question", parameters: [idParameter("id")],
        responses: { 200: response("Comments found") }
      },
      post: {
        tags: ["Comments"], summary: "Comment on a question", security: [{ bearerAuth: [] }],
        parameters: [idParameter("id")], requestBody: jsonBody({ $ref: "#/components/schemas/CommentInput" }),
        responses: { 201: response("Comment created"), 404: response("Question not found") }
      }
    },
    "/answers/{id}/comments": {
      get: {
        tags: ["Comments"], summary: "List comments on an answer", parameters: [idParameter("id")],
        responses: { 200: response("Comments found") }
      },
      post: {
        tags: ["Comments"], summary: "Comment on an answer", security: [{ bearerAuth: [] }],
        parameters: [idParameter("id")], requestBody: jsonBody({ $ref: "#/components/schemas/CommentInput" }),
        responses: { 201: response("Comment created"), 404: response("Answer not found") }
      }
    },
    "/comments/{commentId}": {
      patch: {
        tags: ["Comments"], summary: "Edit your comment", security: [{ bearerAuth: [] }],
        parameters: [idParameter("commentId")], requestBody: jsonBody({ $ref: "#/components/schemas/CommentInput" }),
        responses: { 200: response("Comment updated"), 403: response("Not the comment owner") }
      },
      delete: {
        tags: ["Comments"], summary: "Delete your comment", security: [{ bearerAuth: [] }],
        parameters: [idParameter("commentId")],
        responses: { 204: response("Comment deleted"), 403: response("Not the comment owner") }
      }
    },
    "/questions/{id}/vote": {
      post: {
        tags: ["Votes"], summary: "Vote on a question; resubmitting changes your vote", security: [{ bearerAuth: [] }],
        parameters: [idParameter("id")], requestBody: jsonBody({ $ref: "#/components/schemas/VoteInput" }),
        responses: { 200: response("Vote and updated counts"), 403: response("Cannot vote on your own content") }
      }
    },
    "/answers/{id}/vote": {
      post: {
        tags: ["Votes"], summary: "Vote on an answer; resubmitting changes your vote", security: [{ bearerAuth: [] }],
        parameters: [idParameter("id")], requestBody: jsonBody({ $ref: "#/components/schemas/VoteInput" }),
        responses: { 200: response("Vote and updated counts"), 403: response("Cannot vote on your own content") }
      }
    },
    "/reports": {
      post: {
        tags: ["Reports"], summary: "File a report", security: [{ bearerAuth: [] }],
        requestBody: jsonBody({
          type: "object", required: ["reason"],
          properties: {
            aboutUserId: { type: "string", format: "uuid" }, questionId: { type: "string", format: "uuid" },
            answerId: { type: "string", format: "uuid" }, commentId: { type: "string", format: "uuid" },
            reason: { type: "string", minLength: 5, maxLength: 2000 }
          }
        }),
        responses: { 201: response("Report created"), 404: response("Report target not found") }
      }
    },
    "/admin/users": { get: secured("List users with pagination", [{ name: "page", in: "query", schema: { type: "integer" } }, { name: "limit", in: "query", schema: { type: "integer", maximum: 100 } }]) },
    "/admin/users/{id}": {
      delete: secured("Delete a user", [idParameter("id")], 204)
    },
    "/admin/users/{id}/block": { patch: secured("Block a user", [idParameter("id")]) },
    "/admin/users/{id}/unblock": { patch: secured("Unblock a user", [idParameter("id")]) },
    "/admin/questions/{id}": { delete: secured("Delete an inappropriate question", [idParameter("id")], 204) },
    "/admin/answers/{answerId}": { delete: secured("Delete an inappropriate answer", [idParameter("answerId")], 204) },
    "/admin/comments/{commentId}": { delete: secured("Delete an inappropriate comment", [idParameter("commentId")], 204) },
    "/admin/statistics": { get: secured("Get platform statistics") },
    "/admin/reports": {
      get: secured("List reports", [
        { name: "page", in: "query", schema: { type: "integer" } },
        { name: "limit", in: "query", schema: { type: "integer", maximum: 100 } },
        { name: "status", in: "query", schema: { type: "string", enum: ["PENDING", "REVIEWED", "RESOLVED", "DISMISSED"] } }
      ])
    },
    "/admin/reports/{reportId}": {
      patch: {
        ...secured("Update report status", [idParameter("reportId")]),
        requestBody: jsonBody({
          type: "object", required: ["status"],
          properties: { status: { type: "string", enum: ["PENDING", "REVIEWED", "RESOLVED", "DISMISSED"] } }
        })
      }
    },
    "/admin/tags": {
      get: secured("List tags"),
      post: {
        ...secured("Create a tag"),
        requestBody: jsonBody({ type: "object", required: ["name"], properties: { name: { type: "string", maxLength: 50 } } }),
        responses: { 201: response("Tag created"), 409: response("Tag already exists") }
      }
    },
    "/admin/tags/{tagId}": {
      patch: {
        ...secured("Rename a tag", [idParameter("tagId")]),
        requestBody: jsonBody({ type: "object", required: ["name"], properties: { name: { type: "string", maxLength: 50 } } })
      },
      delete: secured("Delete a tag", [idParameter("tagId")], 204)
    }
  }
};
