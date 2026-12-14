const answerService = require("../services/answer.service");

async function create(req, res) {
  const answer = await answerService.create(
    req.validated.params.id,
    req.user,
    req.validated.body.content,
  );
  res.status(201).json({ data: answer });
}

async function list(req, res) {
  res.json({
    data: await answerService.listForQuestion(req.validated.params.id),
  });
}

async function get(req, res) {
  res.json({
    data: await answerService.getById(req.validated.params.answerId),
  });
}

async function update(req, res) {
  const answer = await answerService.update(
    req.validated.params.answerId,
    req.user,
    req.validated.body.content,
  );
  res.json({ data: answer });
}

async function remove(req, res) {
  await answerService.remove(req.validated.params.answerId, req.user);
  res.status(204).end();
}

async function accept(req, res) {
  res.json({
    data: await answerService.accept(req.validated.params.answerId, req.user),
  });
}

module.exports = { create, list, get, update, remove, accept };
