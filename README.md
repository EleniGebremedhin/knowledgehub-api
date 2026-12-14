# KnowledgeHub API

A REST API for a question-and-answer platform using Node.js, Express, PostgreSQL, and Prisma.

## Project status and team boundary

The starter repository contained no application or Student A implementation. This project provides the shared database schema, API foundation, and Student B functionality. It deliberately does not implement registration, login, profile, question creation, or question-tag assignment endpoints. Those remain Student A's responsibility. Student B's endpoints use a shared JWT middleware that reads and validates the user against PostgreSQL.

Student A can connect their existing registration and question creation services to:

- `sendVerificationForUser(user)` from `src/services/email.service.js` after creating a user. It stores a hash and emails the raw verification token; do not return that token in an API response.
- `awardQuestionAsked(tx, userId, questionId)` from `src/services/reputation.service.js` inside the same Prisma transaction that creates a question.
- `authenticate` from `src/middleware/auth.js` for protected routes. JWT subject may be `sub`, `userId`, or `id`; the middleware does not trust role claims and loads the role from the database.

## Project structure

```text
knowledgehub-api/
├── prisma/
│   ├── migrations/
│   │   ├── 20261211100000_init/migration.sql
│   │   └── migration_lock.toml
│   └── schema.prisma
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/{env.js,prisma.js}
│   ├── controllers/
│   ├── docs/openapi.js
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── validation/
├── test/{api.test.js,unit.test.js}
├── .env.example
├── package.json
└── README.md
```

## Database design

The complete schema is in [`prisma/schema.prisma`](prisma/schema.prisma). Models use UUID primary keys and map camelCase Prisma fields to snake_case PostgreSQL columns.

| Model                                                | Purpose and relationships                                                                                                                                                         |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User`                                               | Account, role, verification/block state, and reputation. Owns questions, answers, comments, votes, reports, tokens, and reputation events.                                        |
| `Question`                                           | Belongs to its author; has answers, comments, votes, reports, and tags.                                                                                                           |
| `Answer`                                             | Belongs to a user and question; has comments, votes, and reports. PostgreSQL has a partial unique index so a question can have at most one accepted answer.                       |
| `Comment`                                            | Belongs to its author and exactly one question or answer. A database check constraint enforces the exclusive target.                                                              |
| `Vote`                                               | Belongs to its voter and exactly one question or answer. Unique constraints prevent a voter from voting twice on the same target; a database check enforces the exclusive target. |
| `Tag` / `QuestionTag`                                | Many-to-many question/tag relation through a composite primary key.                                                                                                               |
| `Report`                                             | Filed by a user, optionally about a user and/or content. At least one target is required by a database check.                                                                     |
| `EmailVerification`, `PasswordReset`, `RefreshToken` | User-owned token records with expiry and cascade deletion. Verification tokens are stored hashed by the integration helper.                                                       |
| `ReputationEvent`                                    | Idempotency ledger for reputation changes, so retries and vote changes do not double count.                                                                                       |

Deleting a user or parent content cascades to dependent records; reports about deleted users set `about_user_id` to null. The initial migration adds PostgreSQL checks not representable in the Prisma schema language.

Reputation rules: question `+5`, answer `+10`, received upvote `+2`, received downvote `-1`, accepted answer `+15`. Vote changes adjust the existing ledger event by the difference; changing an accepted answer moves the acceptance points in a database transaction.

## API endpoints

Base URL: `http://localhost:3000/api/v1`. Protected endpoints require `Authorization: Bearer <access-token>`.

| Method        | Path                                         | Access / behavior                               |
| ------------- | -------------------------------------------- | ----------------------------------------------- |
| POST          | `/auth/register`                             | Public; create account, send verification email |
| POST          | `/auth/login`                                | Public; authenticate and return JWT             |
| POST          | `/auth/logout`                               | Authenticated; revoke refresh token(s)          |
| GET           | `/auth/me`                                   | Authenticated; current user                     |
| GET, PATCH    | `/users/profile`                             | Authenticated; view/update profile              |
| PATCH         | `/users/profile/image`                       | Authenticated; upload profile image             |
| GET           | `/questions`                                 | Public; search, pagination, sorting             |
| POST          | `/questions`                                 | Authenticated; create question with tags        |
| GET           | `/questions/:id`                             | Public; question, counts, tags                  |
| PATCH, DELETE | `/questions/:id`                             | Owner only; update/delete question              |
| GET           | `/tags`, `/tags/:id`                         | Public; list tags or view tag with questions    |
| GET, POST     | `/questions/:id/answers`                     | List / authenticated answer creation            |
| GET           | `/answers/:answerId`                         | Public                                          |
| PATCH, DELETE | `/answers/:answerId`                         | Owner only                                      |
| PATCH         | `/answers/:answerId/accept`                  | Question owner only; moves prior acceptance     |
| GET, POST     | `/questions/:id/comments`                    | List / authenticated comment creation           |
| GET, POST     | `/answers/:id/comments`                      | List / authenticated comment creation           |
| PATCH, DELETE | `/comments/:commentId`                       | Owner only                                      |
| POST          | `/questions/:id/vote`                        | Authenticated upvote/downvote; repeat to change |
| POST          | `/answers/:id/vote`                          | Authenticated upvote/downvote; repeat to change |
| POST          | `/reports`                                   | Authenticated; file a report                    |
| GET           | `/admin/users`                               | Admin; paginated user list                      |
| DELETE        | `/admin/users/:id`                           | Admin                                           |
| PATCH         | `/admin/users/:id/block`                     | Admin                                           |
| PATCH         | `/admin/users/:id/unblock`                   | Admin                                           |
| DELETE        | `/admin/questions/:id`                       | Admin                                           |
| DELETE        | `/admin/answers/:answerId`                   | Admin                                           |
| DELETE        | `/admin/comments/:commentId`                 | Admin                                           |
| GET           | `/admin/statistics`                          | Admin                                           |
| GET, PATCH    | `/admin/reports`, `/admin/reports/:reportId` | Admin; view and update report status            |
| GET, POST     | `/admin/tags`                                | Admin; list/create tags                         |
| PATCH, DELETE | `/admin/tags/:tagId`                         | Admin; rename/delete tags                       |

API documentation is available at `http://localhost:3000/api-docs`; the OpenAPI JSON is at `/openapi.json`.

Question listing accepts `search`, `page`, `limit` (maximum 100), and `sort` (`newest`, `popular`, `unanswered`). Search matches title/description. Response:

```json
{
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 45, "totalPages": 5 }
}
```

## Environment variables

Copy `.env.example` to `.env` and set values for your machine:

| Variable                                                              |  Required | Purpose                                          |
| --------------------------------------------------------------------- | --------: | ------------------------------------------------ |
| `NODE_ENV`                                                            |        No | `development`, `test`, or `production`           |
| `PORT`                                                                |        No | HTTP port; defaults to `3000`                    |
| `DATABASE_URL`                                                        |       Yes | PostgreSQL connection string                     |
| `JWT_SECRET`                                                          |       Yes | Shared JWT signing secret; minimum 32 characters |
| `JWT_EXPIRES_IN`                                                      |        No | Shared auth configuration default (`1d`)         |
| `CLIENT_ORIGIN`                                                       |        No | CORS allowed origin                              |
| `API_BASE_URL`                                                        |        No | Public API URL for integrations                  |
| `EMAIL_VERIFICATION_URL`                                              |        No | Frontend verification page                       |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | For email | SMTP transport configuration                     |
| `SMTP_FROM`                                                           |        No | Sender display address                           |
| `RESEND_API_KEY`, `RESEND_FROM`                                       | For email | Resend API key and sender address                |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`| For upload| Cloudinary credentials for profile images        |

Email-dependent actions log a delivery error and do not roll back an already completed answer or acceptance if SMTP is unavailable. SMTP credentials are never included in API responses. The service logs a warning if it is not configured.

## Install, migrate, and run

PowerShell:

```powershell
Copy-Item .env.example .env
# Edit .env and create the PostgreSQL database first.
npm install
npm run prisma:generate
npm run prisma:deploy
npm start
```

For development, use `npm run dev`. To create a migration after editing the Prisma schema, run `npm run prisma:migrate -- --name <migration-name>`, then commit the generated migration. For an empty database during local development, `npx prisma migrate dev` applies all committed migrations and generates the client.

## Postman request examples and feature checks

Set Postman variables `baseUrl=http://localhost:3000/api/v1`, `token=<valid Student A JWT>`, and IDs copied from your database. For protected requests use Bearer Token auth with `{{token}}`.

Create an answer — `POST {{baseUrl}}/questions/{{questionId}}/answers`:

```json
{ "content": "Use a signed JWT and validate its claims on the server." }
```

Then verify owner restrictions and read/update/delete:

- `GET {{baseUrl}}/questions/{{questionId}}/answers`
- `GET {{baseUrl}}/answers/{{answerId}}`
- `PATCH {{baseUrl}}/answers/{{answerId}}` with `{"content":"Updated answer"}` as the owner (expect 200); repeat as another user (expect 403).
- `DELETE {{baseUrl}}/answers/{{answerId}}` as the owner (expect 204); repeat after deletion (expect 404).

Accept an answer — `PATCH {{baseUrl}}/answers/{{answerId}}/accept` as the question owner (expect 200 and +15 reputation for the answer author). Accept a different answer to that same question and verify the first answer becomes unaccepted and the +15 moves to the new author. A non-owner should receive 403.

Comments:

- `POST {{baseUrl}}/questions/{{questionId}}/comments` or `POST {{baseUrl}}/answers/{{answerId}}/comments` with `{"content":"Helpful detail."}`.
- `GET` the corresponding comments path; edit with `PATCH {{baseUrl}}/comments/{{commentId}}`; delete with `DELETE` as owner (or use `/admin/comments/{{commentId}}` as admin).

Voting — `POST {{baseUrl}}/questions/{{questionId}}/vote` (use `/answers/{{answerId}}/vote` for answers):

```json
{ "voteType": "UPVOTE" }
```

The response contains the vote and `counts` (`upvotes`, `downvotes`, `score`). Submit `{"voteType":"DOWNVOTE"}` again as the same voter to change the vote and check the recipient's reputation reflects `-1`, not both the old `+2` and new `-1`. Voting on your own content returns 403.

Search and listing examples:

- `GET {{baseUrl}}/questions?search=jwt&page=1&limit=10&sort=newest`
- `GET {{baseUrl}}/questions?page=2&limit=5&sort=popular`
- `GET {{baseUrl}}/questions?sort=unanswered`

Check `pagination.total` and `totalPages`, matching title/description search, newest ordering, popular vote ordering, and that unanswered results have no answers.

Admin examples (use an ADMIN user's token):

- `GET {{baseUrl}}/admin/users?page=1&limit=10`
- `PATCH {{baseUrl}}/admin/users/{{userId}}/block`, then `/unblock`
- `GET {{baseUrl}}/admin/statistics`
- `POST {{baseUrl}}/admin/tags` with `{"name":"postgresql"}`, then test `GET`, rename with `PATCH`, and remove with `DELETE`.
- `POST {{baseUrl}}/reports` with `{"questionId":"<uuid>","reason":"Contains inappropriate content"}`; review via `GET {{baseUrl}}/admin/reports?status=PENDING`, then update `PATCH {{baseUrl}}/admin/reports/{{reportId}}` with `{"status":"RESOLVED"}`.
- Verify non-admins receive 403 from `/admin/*`; test admin removal of content via `DELETE /admin/questions/{{questionId}}` or `/admin/answers/{{answerId}}`.

## Tests

Run the local automated checks with `npm test`. They cover pagination calculation, Zod query/vote validation, health, unauthenticated access, and OpenAPI availability without requiring a database. The Postman scenarios above cover answer CRUD, acceptance/reputation, comments, voting/vote changes, admin/report operations, and search/pagination/sorting against a migrated PostgreSQL database.

## Known integration boundary

The repository did not contain Student A's authentication, registration, profile, question-writing, or tag-assignment code, so these are not claimed as implemented. Registration email and question-creation reputation are exposed as service hooks for Student A. The provided JWT middleware expects the same `JWT_SECRET` and a user identifier in `sub`, `userId`, or `id`.
