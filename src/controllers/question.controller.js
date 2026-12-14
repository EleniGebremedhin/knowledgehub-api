const questionService = require("../services/question.service");

async function list(req, res) {
  res.json(await questionService.list(req.validated.query));
}

async function get(req, res) {
  res.json({ data: await questionService.getById(req.validated.params.id) });
}

async function create(req, res) {
  const data = await questionService.create(req.user.id, req.validated.body);
  res.status(201).json({ data });
}

async function update(req, res) {
  const data = await questionService.update(req.validated.params.id, req.user.id, req.validated.body);
  res.json({ data });
}

async function remove(req, res) {
  await questionService.remove(req.validated.params.id, req.user.id);
  res.status(204).send();
}

module.exports = { list, get, create, update, remove };
