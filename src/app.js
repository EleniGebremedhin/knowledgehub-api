const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const swaggerUi = require("swagger-ui-express");
const env = require("./config/env");
const openapi = require("./docs/openapi");
const errorHandler = require("./middleware/error-handler");
const authRoutes = require("./routes/auth.routes");
const usersRoutes = require("./routes/users.routes");
const questionsRoutes = require("./routes/questions.routes");
const tagsRoutes = require("./routes/tags.routes");
const answersRoutes = require("./routes/answers.routes");
const commentsRoutes = require("./routes/comments.routes");
const votesRoutes = require("./routes/votes.routes");
const reportsRoutes = require("./routes/reports.routes");
const adminRoutes = require("./routes/admin.routes");

const app = express();
const api = express.Router();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.get("/openapi.json", (req, res) => res.json(openapi));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));

api.use("/auth", authRoutes);
api.use("/users", usersRoutes);
api.use(questionsRoutes);
api.use("/tags", tagsRoutes);
api.use(answersRoutes);
api.use(commentsRoutes);
api.use(votesRoutes);
api.use(reportsRoutes);
api.use("/admin", adminRoutes);
app.use("/api/v1", api);

app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use(errorHandler);

module.exports = app;
