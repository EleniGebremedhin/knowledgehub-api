const prisma = require("../config/prisma");
const HttpError = require("../utils/http-error");

async function create(targetType, targetId, userId, content) {
  const targetModel = targetType === "question" ? prisma.question : prisma.answer;
  const target = await targetModel.findUnique({ where: { id: targetId }, select: { id: true } });
  if (!target) throw new HttpError(404, `${targetType === "question" ? "Question" : "Answer"} not found`);
  return prisma.comment.create({
    data: {
      content,
      userId,
      ...(targetType === "question" ? { questionId: targetId } : { answerId: targetId })
    },
    include: { author: { select: { id: true, name: true, profileImage: true } } }
  });
}

async function list(targetType, targetId) {
  const targetModel = targetType === "question" ? prisma.question : prisma.answer;
  const target = await targetModel.findUnique({ where: { id: targetId }, select: { id: true } });
  if (!target) throw new HttpError(404, `${targetType === "question" ? "Question" : "Answer"} not found`);
  return prisma.comment.findMany({
    where: targetType === "question" ? { questionId: targetId } : { answerId: targetId },
    orderBy: { createdAt: "asc" },
    include: { author: { select: { id: true, name: true, profileImage: true } } }
  });
}

async function update(commentId, userId, content) {
  const comment = await prisma.comment.findUnique({ where: { id: commentId }, select: { id: true, userId: true } });
  if (!comment) throw new HttpError(404, "Comment not found");
  if (comment.userId !== userId) throw new HttpError(403, "You can only edit your own comment");
  return prisma.comment.update({
    where: { id: commentId },
    data: { content },
    include: { author: { select: { id: true, name: true, profileImage: true } } }
  });
}

async function remove(commentId, user, admin = false) {
  const comment = await prisma.comment.findUnique({ where: { id: commentId }, select: { id: true, userId: true } });
  if (!comment) throw new HttpError(404, "Comment not found");
  if (!admin && comment.userId !== user.id) {
    throw new HttpError(403, "Only the comment owner or an administrator can delete this comment");
  }
  await prisma.comment.delete({ where: { id: commentId } });
}

module.exports = { create, list, update, remove };
