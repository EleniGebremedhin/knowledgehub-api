const prisma = require("../config/prisma");
const HttpError = require("../utils/http-error");

async function create(userId, input) {
  const checks = [];
  if (input.aboutUserId) checks.push(prisma.user.findUnique({ where: { id: input.aboutUserId }, select: { id: true } }));
  if (input.questionId) checks.push(prisma.question.findUnique({ where: { id: input.questionId }, select: { id: true } }));
  if (input.answerId) checks.push(prisma.answer.findUnique({ where: { id: input.answerId }, select: { id: true } }));
  if (input.commentId) checks.push(prisma.comment.findUnique({ where: { id: input.commentId }, select: { id: true } }));
  const targets = await Promise.all(checks);
  if (targets.some((target) => !target)) throw new HttpError(404, "One or more report targets were not found");

  return prisma.report.create({
    data: { filedByUserId: userId, ...input },
    select: { id: true, reason: true, status: true, createdAt: true }
  });
}

module.exports = { create };
