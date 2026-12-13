const adminService = require("../services/admin.service");
const questionService = require("../services/question.service");
const answerService = require("../services/answer.service");
const commentService = require("../services/comment.service");

async function users(req, res) {
  res.json(await adminService.listUsers(req.validated.query));
}

async function deleteUser(req, res) {
  await adminService.deleteUser(req.validated.params.id, req.user.id);
  res.status(204).end();
}

async function blockUser(req, res) {
  res.json({ data: await adminService.setBlocked(req.validated.params.id, true, req.user.id) });
}

async function unblockUser(req, res) {
  res.json({ data: await adminService.setBlocked(req.validated.params.id, false, req.user.id) });
}

async function deleteQuestion(req, res) {
  await questionService.removeByAdmin(req.validated.params.id);
  res.status(204).end();
}

async function deleteAnswer(req, res) {
  await answerService.remove(req.validated.params.answerId, null, true);
  res.status(204).end();
}

async function deleteComment(req, res) {
  await commentService.remove(req.validated.params.commentId, null, true);
  res.status(204).end();
}

async function statistics(req, res) {
  res.json({ data: await adminService.stats() });
}

async function reports(req, res) {
  res.json(await adminService.listReports(req.validated.query));
}

async function updateReport(req, res) {
  res.json({
    data: await adminService.updateReport(req.validated.params.reportId, req.validated.body.status)
  });
}

async function tags(req, res) {
  res.json({ data: await adminService.listTags() });
}

async function createTag(req, res) {
  const tag = await adminService.createTag(req.validated.body.name);
  res.status(201).json({ data: tag });
}

async function updateTag(req, res) {
  res.json({
    data: await adminService.updateTag(req.validated.params.tagId, req.validated.body.name)
  });
}

async function deleteTag(req, res) {
  await adminService.deleteTag(req.validated.params.tagId);
  res.status(204).end();
}

module.exports = {
  users, deleteUser, blockUser, unblockUser, deleteQuestion, deleteAnswer, deleteComment,
  statistics, reports, updateReport, tags, createTag, updateTag, deleteTag
};
