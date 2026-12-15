# KnowledgeHub API

A RESTful question-and-answer platform API built with Node.js, Express, PostgreSQL, and Prisma.

The API supports user authentication, questions, answers, comments, voting, reputation management, reports, and administrative operations.

## Features

- User registration and login with JWT authentication
- Password hashing with bcrypt
- User profile viewing and updating
- Profile image upload using Cloudinary
- Question creation, listing, searching, updating, and deletion
- Question tags
- Answer creation, editing, deletion, and acceptance
- Comments on questions and answers
- Upvotes and downvotes
- Automatic reputation updates
- Report submission and administrative review
- Admin user management and content moderation
- Email verification and notification services
- Request validation using Zod
- API documentation using Swagger/OpenAPI
- Security headers, CORS, and API rate limiting
- Automated tests, including an end-to-end API workflow

## Technology Stack

| Technology          | Purpose                     |
| ------------------- | --------------------------- |
| Node.js             | JavaScript runtime          |
| Express 4           | REST API framework          |
| PostgreSQL          | Relational database         |
| Prisma 6            | ORM and database migrations |
| JWT                 | Authentication              |
| bcryptjs            | Password hashing            |
| Zod                 | Request validation          |
| Supertest           | HTTP integration testing    |
| Node.js Test Runner | Automated tests             |
| Swagger UI          | API documentation           |
| Resend / Nodemailer | Email delivery              |
| Cloudinary          | Profile image storage       |

## Project Structure

```text
knowledgehub-api/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── controllers/
│   ├── docs/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── validation/
│   ├── app.js
│   └── server.js
├── test/
│   ├── api.test.js
│   ├── unit.test.js
│   └── workflow.test.js
├── .env.example
├── package.json
└── README.md
```

## Requirements

- Node.js 20 or later
- npm
- PostgreSQL
- Git

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/EleniGebremedhin/knowledgehub-api.git
cd knowledgehub-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example environment file:

PowerShell:

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure your local values.

```env
NODE_ENV=development
PORT=3000

DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/knowledgehub_final_db?schema=public"

JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1d

CLIENT_ORIGIN=http://localhost:5173
API_BASE_URL=http://localhost:3000

SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=KnowledgeHub <no-reply@example.com>

RESEND_API_KEY=
RESEND_FROM=KnowledgeHub <onboarding@resend.dev>

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Replace `YOUR_PASSWORD` with your local PostgreSQL password. Use a strong JWT secret of at least 32 characters.

Never commit your `.env` file or expose database credentials and API keys.

### 4. Create the PostgreSQL database

Create a PostgreSQL database named:

```text
knowledgehub_final_db
```

The database must exist before running migrations.

### 5. Generate Prisma Client

```bash
npm run prisma:generate
```

### 6. Apply database migrations

```bash
npm run prisma:deploy
```

This applies the committed migrations to your database.

### 7. Start the application

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The API runs at:

```text
http://localhost:3000
```

## API Documentation

Swagger UI:

```text
http://localhost:3000/api-docs
```

OpenAPI JSON:

```text
http://localhost:3000/openapi.json
```

Health check:

```text
http://localhost:3000/health
```

A successful health check returns:

```json
{
  "status": "ok"
}
```

## API Endpoints

Base URL:

```text
http://localhost:3000/api/v1
```

Protected endpoints require a valid JWT access token in the request header:

```text
Authorization: Bearer <access-token>
```

### Authentication

| Method | Endpoint         | Access        |
| ------ | ---------------- | ------------- |
| POST   | `/auth/register` | Public        |
| POST   | `/auth/login`    | Public        |
| POST   | `/auth/logout`   | Authenticated |
| GET    | `/auth/me`       | Authenticated |

### Users

| Method | Endpoint               | Access        |
| ------ | ---------------------- | ------------- |
| GET    | `/users/profile`       | Authenticated |
| PATCH  | `/users/profile`       | Authenticated |
| PATCH  | `/users/profile/image` | Authenticated |

Profile image upload uses multipart form data with the field name `image`.

### Questions

| Method | Endpoint         | Access         |
| ------ | ---------------- | -------------- |
| GET    | `/questions`     | Public         |
| GET    | `/questions/:id` | Public         |
| POST   | `/questions`     | Authenticated  |
| PATCH  | `/questions/:id` | Question owner |
| DELETE | `/questions/:id` | Question owner |

Question listing supports search, pagination, and sorting.

Example:

```text
GET /api/v1/questions?search=javascript&page=1&limit=10&sort=newest
```

Supported sorting options:

- `newest`
- `popular`
- `unanswered`

### Tags

| Method | Endpoint    | Access |
| ------ | ----------- | ------ |
| GET    | `/tags`     | Public |
| GET    | `/tags/:id` | Public |

### Answers

| Method | Endpoint                    | Access         |
| ------ | --------------------------- | -------------- |
| POST   | `/questions/:id/answers`    | Authenticated  |
| GET    | `/questions/:id/answers`    | Public         |
| GET    | `/answers/:answerId`        | Public         |
| PATCH  | `/answers/:answerId`        | Answer owner   |
| DELETE | `/answers/:answerId`        | Answer owner   |
| PATCH  | `/answers/:answerId/accept` | Question owner |

### Comments

| Method | Endpoint                  | Access        |
| ------ | ------------------------- | ------------- |
| POST   | `/questions/:id/comments` | Authenticated |
| GET    | `/questions/:id/comments` | Public        |
| POST   | `/answers/:id/comments`   | Authenticated |
| GET    | `/answers/:id/comments`   | Public        |
| PATCH  | `/comments/:commentId`    | Comment owner |
| DELETE | `/comments/:commentId`    | Comment owner |

### Votes

| Method | Endpoint              | Access        |
| ------ | --------------------- | ------------- |
| POST   | `/questions/:id/vote` | Authenticated |
| POST   | `/answers/:id/vote`   | Authenticated |

Supported vote types:

- `UPVOTE`
- `DOWNVOTE`

A user can change their vote by submitting another vote for the same content. Users cannot vote on their own content.

### Reports

| Method | Endpoint   | Access        |
| ------ | ---------- | ------------- |
| POST   | `/reports` | Authenticated |

Users can report questions, answers, comments, or other users.

### Administration

All administrative endpoints require an authenticated user with the `ADMIN` role.

| Method | Endpoint                     |
| ------ | ---------------------------- |
| GET    | `/admin/users`               |
| DELETE | `/admin/users/:id`           |
| PATCH  | `/admin/users/:id/block`     |
| PATCH  | `/admin/users/:id/unblock`   |
| DELETE | `/admin/questions/:id`       |
| DELETE | `/admin/answers/:answerId`   |
| DELETE | `/admin/comments/:commentId` |
| GET    | `/admin/statistics`          |
| GET    | `/admin/reports`             |
| PATCH  | `/admin/reports/:reportId`   |
| GET    | `/admin/tags`                |
| POST   | `/admin/tags`                |
| PATCH  | `/admin/tags/:tagId`         |
| DELETE | `/admin/tags/:tagId`         |

## Reputation System

The API maintains user reputation through recorded reputation events.

| Action                    | Reputation |
| ------------------------- | ---------: |
| Asking a question         |         +5 |
| Writing an answer         |        +10 |
| Receiving an upvote       |         +2 |
| Receiving a downvote      |         -1 |
| Having an answer accepted |        +15 |

Reputation changes are managed through database transactions and an event ledger to prevent duplicate point calculations.

Changing a vote adjusts the existing reputation event rather than counting both votes. Accepting a different answer transfers the acceptance points to the new answer owner.

## Database Design

The Prisma schema is located at:

```text
prisma/schema.prisma
```

Main models include:

- `User`
- `Question`
- `Answer`
- `Comment`
- `Vote`
- `Tag`
- `QuestionTag`
- `Report`
- `EmailVerification`
- `PasswordReset`
- `RefreshToken`
- `ReputationEvent`

The database uses UUID identifiers, relational constraints, indexes, and migrations.

## Environment Variables

| Variable                | Purpose                        |
| ----------------------- | ------------------------------ |
| `NODE_ENV`              | Application environment        |
| `PORT`                  | Server port                    |
| `DATABASE_URL`          | PostgreSQL connection string   |
| `JWT_SECRET`            | JWT signing secret             |
| `JWT_EXPIRES_IN`        | JWT expiration setting         |
| `CLIENT_ORIGIN`         | Allowed frontend origin        |
| `API_BASE_URL`          | Public API base URL            |
| `SMTP_HOST`             | SMTP server                    |
| `SMTP_PORT`             | SMTP port                      |
| `SMTP_SECURE`           | SMTP secure connection setting |
| `SMTP_USER`             | SMTP username                  |
| `SMTP_PASSWORD`         | SMTP password                  |
| `SMTP_FROM`             | Email sender address           |
| `RESEND_API_KEY`        | Resend API key                 |
| `RESEND_FROM`           | Resend sender address          |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account name        |
| `CLOUDINARY_API_KEY`    | Cloudinary API key             |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret          |

Email and Cloudinary services require their respective credentials. Without email configuration, email delivery will not work, although the API's non-email operations can still be tested.

## Running Tests

Run the automated test suite:

```bash
npm test
```

The tests use Node.js's built-in test runner and Supertest.

The suite includes:

- Health endpoint checks
- Authentication middleware checks
- Protected route checks
- API documentation checks
- Pagination and query validation
- Vote validation
- Reputation calculation and idempotency
- Registration and profile validation
- Question creation validation
- End-to-end API workflow

### Integration test database

The end-to-end workflow test uses a real PostgreSQL database and is explicitly guarded to run only when the database name is `knowledgehub_final_db`.

Make sure your `.env` points to that dedicated test database before running `npm test`.

The workflow test creates temporary users and related records, then removes the test users after completion.

Do not use a production database for automated tests.

## Security

The application includes:

- JWT authentication
- Role-based authorization
- Password hashing
- Request validation
- Helmet security headers
- CORS configuration
- API rate limiting
- Database-backed user authorization
- Ownership checks for user content
- Environment-based secret configuration

## License

This project is currently maintained as an academic software engineering project.

## Deployment

The KnowledgeHub API is deployed on Render and uses a hosted PostgreSQL database.

### Live API

Base URL: https://knowledgehub-api-xv81.onrender.com

### Live API Documentation

Swagger UI: https://knowledgehub-api-xv81.onrender.com/api-docs

OpenAPI JSON: https://knowledgehub-api-xv81.onrender.com/openapi.json

### Health Check

https://knowledgehub-api-xv81.onrender.com/health

A successful health check returns:

```json
{
  "status": "ok"
}
```

### Deployment Platform

- Backend hosting: Render
- Database: Render PostgreSQL
- Database migrations: Prisma Migrate
- Deployment branch: `feature/knowledgehub-final`

Production secrets and database credentials are configured through Render environment variables and are not stored in this repository.
