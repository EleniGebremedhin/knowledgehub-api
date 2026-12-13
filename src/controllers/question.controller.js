const questionService = require("../services/question.service");

async function list(req, res) {
  res.json(await questionService.list(req.validated.query));
}

async function get(req, res) {
  res.json({ data: await questionService.getById(req.validated.params.id) });
}

module.exports = { list, get };
