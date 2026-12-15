const reportService = require("../services/report.service");

async function create(req, res) {
  const report = await reportService.create(req.user.id, req.validated.body);
  res.status(201).json({ data: report });
}

module.exports = { create };
