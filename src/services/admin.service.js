const prisma = require("../config/prisma");
const HttpError = require("../utils/http-error");
const { paginationFromQuery, paginationMeta } = require("../utils/pagination");

async function listUsers(query) {
  const { page, limit, skip } = paginationFromQuery(query);
  const [total, data] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true, name: true, email: true, role: true, reputation: true,
        isVerified: true, isBlocked: true, createdAt: true,
        _count: { select: { questions: true, answers: true } }
      }
    })
  ]);
  return { data, pagination: paginationMeta(page, limit, total) };
}

async function deleteUser(userId, currentUserId) {
  if (userId === currentUserId) throw new HttpError(400, "Administrators cannot delete their own account");
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      include: {
        questions: { select: { id: true } },
        answers: { select: { id: true, questionId: true, isAccepted: true } },
        votes: { select: { id: true } }
      }
    });
    if (!user) throw new HttpError(404, "User not found");

    const questionIds = user.questions.map((question) => question.id);
    const answerIds = user.answers.map((answer) => answer.id);
    const votesOnOwnedContent = questionIds.length || answerIds.length
      ? await tx.vote.findMany({
          where: {
            OR: [
              ...(questionIds.length ? [{ questionId: { in: questionIds } }] : []),
              ...(answerIds.length ? [{ answerId: { in: answerIds } }] : [])
            ]
          },
          select: { id: true }
        })
      : [];
    const voteIds = new Set([
      ...user.votes.map((vote) => vote.id),
      ...votesOnOwnedContent.map((vote) => vote.id)
    ]);
    for (const voteId of voteIds) {
      const event = await tx.reputationEvent.findUnique({ where: { sourceKey: `vote:${voteId}` } });
      if (!event || event.points === 0) continue;
      await tx.user.update({
        where: { id: event.userId },
        data: { reputation: { decrement: event.points } }
      });
      await tx.reputationEvent.update({
        where: { id: event.id },
        data: { points: 0 }
      });
    }

    const acceptedQuestionIds = new Set([
      ...questionIds,
      ...user.answers.filter((answer) => answer.isAccepted).map((answer) => answer.questionId)
    ]);
    for (const acceptedQuestionId of acceptedQuestionIds) {
      const event = await tx.reputationEvent.findUnique({
        where: { sourceKey: `accepted:${acceptedQuestionId}` }
      });
      if (event && event.points !== 0) {
        await tx.user.update({
          where: { id: event.userId },
          data: { reputation: { decrement: event.points } }
        });
        await tx.reputationEvent.update({
          where: { id: event.id },
          data: { points: 0 }
        });
      }
    }

    await tx.user.delete({ where: { id: userId } });
  });
}

async function setBlocked(userId, isBlocked, currentUserId) {
  if (isBlocked && userId === currentUserId) throw new HttpError(400, "Administrators cannot block their own account");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, isBlocked: true } });
  if (!user) throw new HttpError(404, "User not found");
  return prisma.user.update({
    where: { id: userId },
    data: { isBlocked },
    select: { id: true, isBlocked: true }
  });
}

async function listReports(query) {
  const { page, limit, skip } = paginationFromQuery(query);
  const where = query.status ? { status: query.status } : {};
  const [total, data] = await prisma.$transaction([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        filedBy: { select: { id: true, name: true, email: true } },
        aboutUser: { select: { id: true, name: true } },
        question: { select: { id: true, title: true } },
        answer: { select: { id: true, content: true } },
        comment: { select: { id: true, content: true } }
      }
    })
  ]);
  return { data, pagination: paginationMeta(page, limit, total) };
}

async function updateReport(reportId, status) {
  const report = await prisma.report.findUnique({ where: { id: reportId }, select: { id: true } });
  if (!report) throw new HttpError(404, "Report not found");
  return prisma.report.update({ where: { id: reportId }, data: { status } });
}

async function stats() {
  const [users, questions, answers, comments, votes, pendingReports] = await Promise.all([
    prisma.user.count(),
    prisma.question.count(),
    prisma.answer.count(),
    prisma.comment.count(),
    prisma.vote.count(),
    prisma.report.count({ where: { status: "PENDING" } })
  ]);
  return { users, questions, answers, comments, votes, pendingReports };
}

async function listTags() {
  return prisma.tag.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { questions: true } } } });
}

async function createTag(name) {
  return prisma.tag.create({ data: { name }, include: { _count: { select: { questions: true } } } });
}

async function updateTag(tagId, name) {
  const exists = await prisma.tag.findUnique({ where: { id: tagId }, select: { id: true } });
  if (!exists) throw new HttpError(404, "Tag not found");
  return prisma.tag.update({ where: { id: tagId }, data: { name } });
}

async function deleteTag(tagId) {
  const exists = await prisma.tag.findUnique({ where: { id: tagId }, select: { id: true } });
  if (!exists) throw new HttpError(404, "Tag not found");
  await prisma.tag.delete({ where: { id: tagId } });
}

module.exports = {
  listUsers, deleteUser, setBlocked, listReports, updateReport, stats,
  listTags, createTag, updateTag, deleteTag
};
