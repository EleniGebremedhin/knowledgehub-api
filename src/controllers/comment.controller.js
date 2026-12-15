const commentService = require("../services/comment.service");

function createFor(targetType) {
  return async (req, res) => {
    const comment = await commentService.create(
      targetType,
      req.validated.params.id,
      req.user.id,
      req.validated.body.content
    );
    res.status(201).json({ data: comment });
  };
}

function listFor(targetType) {
  return async (req, res) => {
    res.json({ data: await commentService.list(targetType, req.validated.params.id) });
  };
}

async function update(req, res) {
  const comment = await commentService.update(
    req.validated.params.commentId,
    req.user.id,
    req.validated.body.content
  );
  res.json({ data: comment });
}

async function remove(req, res) {
  await commentService.remove(req.validated.params.commentId, req.user);
  res.status(204).end();
}

module.exports = { createFor, listFor, update, remove };
