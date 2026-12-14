const prisma = require("../config/prisma");
const HttpError = require("../utils/http-error");
const reputation = require("./reputation.service");
const { paginationFromQuery, paginationMeta } = require("../utils/pagination");

const questionInclude = {
  author: { select: { id: true, name: true, profileImage: true } },
  tags: { include: { tag: true } },
  _count: { select: { answers: true, votes: true, comments: true } }
};

function formatQuestion(question) {
  return {
    ...question,
    tags: question.tags.map((entry) => entry.tag)
  };
}

function buildTagWrites(tags) {
  return tags.map((name) => ({
    tag: {
      connectOrCreate: {
        where: { name },
        create: { name }
      }
    }
  }));
}

async function list(query) {
  const { page, limit, skip } = paginationFromQuery(query);
  const where = {
    ...(query.search ? {
      OR: [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } }
      ]
    } : {}),
    ...(query.sort === "unanswered" ? { answers: { none: {} } } : {})
  };
  const orderBy = query.sort === "popular"
    ? [{ votes: { _count: "desc" } }, { views: "desc" }, { createdAt: "desc" }]
    : [{ createdAt: "desc" }];

  const [total, questions] = await prisma.$transaction([
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        author: { select: { id: true, name: true, profileImage: true } },
        tags: { include: { tag: true } },
        _count: { select: { answers: true, votes: true, comments: true } }
      }
    })
  ]);
  const votes = await prisma.vote.groupBy({
    by: ["questionId", "voteType"],
    where: { questionId: { in: questions.map((question) => question.id) } },
    _count: { _all: true }
  });
  const voteCounts = new Map(questions.map((question) => [question.id, { upvotes: 0, downvotes: 0 }]));
  for (const vote of votes) {
    const counts = voteCounts.get(vote.questionId);
    if (vote.voteType === "UPVOTE") counts.upvotes = vote._count._all;
    else counts.downvotes = vote._count._all;
  }

  return {
    data: questions.map((question) => ({
      ...question,
      tags: question.tags.map((entry) => entry.tag),
      voteCounts: voteCounts.get(question.id)
    })),
    pagination: paginationMeta(page, limit, total)
  };
}

async function getById(questionId) {
  const exists = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true }
  });
  if (!exists) throw new HttpError(404, "Question not found");

  const question = await prisma.question.update({
    where: { id: questionId },
    data: { views: { increment: 1 } },
    include: {
      author: { select: { id: true, name: true, profileImage: true } },
      tags: { include: { tag: true } },
      _count: { select: { answers: true, votes: true, comments: true } }
    }
  });
  return {
    ...question,
    tags: question.tags.map((entry) => entry.tag),
    voteCounts: await getVoteCounts(questionId)
  };
}

async function create(userId, { title, description, tags }) {
  const question = await prisma.question.create({
    data: {
      title,
      description,
      userId,
      tags: { create: buildTagWrites(tags) }
    },
    include: questionInclude
  });
  return {
    ...formatQuestion(question),
    voteCounts: { upvotes: 0, downvotes: 0 }
  };
}

async function update(questionId, userId, { title, description, tags }) {
  const existing = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true, userId: true }
  });
  if (!existing) throw new HttpError(404, "Question not found");
  if (existing.userId !== userId) {
    throw new HttpError(403, "You can only update your own questions");
  }

  const data = {};
  if (title !== undefined) data.title = title;
  if (description !== undefined) data.description = description;
  if (tags !== undefined) {
    data.tags = {
      deleteMany: {},
      create: buildTagWrites(tags)
    };
  }

  const question = await prisma.question.update({
    where: { id: questionId },
    data,
    include: questionInclude
  });
  return {
    ...formatQuestion(question),
    voteCounts: await getVoteCounts(questionId)
  };
}

async function remove(questionId, userId) {
  const existing = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true, userId: true }
  });
  if (!existing) throw new HttpError(404, "Question not found");
  if (existing.userId !== userId) {
    throw new HttpError(403, "You can only delete your own questions");
  }
  await removeByAdmin(questionId);
}

async function getVoteCounts(questionId) {
  const counts = await prisma.vote.groupBy({
    by: ["voteType"],
    where: { questionId },
    _count: { _all: true }
  });
  return {
    upvotes: counts.find((item) => item.voteType === "UPVOTE")?._count._all || 0,
    downvotes: counts.find((item) => item.voteType === "DOWNVOTE")?._count._all || 0
  };
}

async function removeByAdmin(questionId) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: { answers: { select: { id: true } }, votes: { select: { id: true } } }
  });
  if (!question) throw new HttpError(404, "Question not found");

  await prisma.$transaction(async (tx) => {
    await reputation.removeQuestionReputation(tx, questionId);
    for (const answer of question.answers) {
      await reputation.removeAnswerReputation(tx, answer.id);
    }
    await reputation.updateAcceptedAnswerReputation(tx, questionId, null);
    const answerVotes = await tx.vote.findMany({
      where: { answerId: { in: question.answers.map((answer) => answer.id) } },
      select: { id: true }
    });
    for (const vote of [...question.votes, ...answerVotes]) {
      await reputation.removeVoteReputation(tx, vote.id);
    }
    await tx.question.delete({ where: { id: questionId } });
  });
}

module.exports = { list, getById, create, update, remove, getVoteCounts, removeByAdmin };
