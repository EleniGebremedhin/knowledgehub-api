const HttpError = require("../utils/http-error");

module.exports = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  if (error.name === "MulterError") {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Image must not exceed 5 MB"
      : error.message;
    return res.status(status).json({ error: message });
  }

  if (error.code === "P2002") {
    return res.status(409).json({ error: "A record with these values already exists" });
  }
  if (error.code === "P2025") {
    return res.status(404).json({ error: "Record not found" });
  }
  if (error.code === "P2034") {
    return res.status(409).json({ error: "Concurrent update detected; retry the request" });
  }
  if (error.code === "P2003" || error.code === "P2014") {
    return res.status(400).json({ error: "The requested operation violates a relationship constraint" });
  }

  console.error("Unhandled API error", error);
  return res.status(500).json({ error: "Internal server error" });
};
