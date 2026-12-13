const prisma = require("../config/prisma");
const HttpError = require("../utils/http-error");
const reputation = require("./reputation.service");
const { notifyQuestionOwner, notifyAnswerAccepted } = require("./email.service");

const answerSelection = {
  id: true,
  content: true,
  userId: true,
  questionId: true,
  isAccepted: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { id: true, name: true, profileImage: true } },
  _count: { select: { comments: true, votes: true } }
};

async function create(questionId, user, content) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true, title: true, userId: true, author: { select: { id: true, email: true } } }
  });
  if (!question) throw new HttpError(404, "Question not found");

  const answer = await prisma.$transaction(async (tx) => {
    const created = await tx.answer.create({
      data: { questionId, userId: user.id, content },
      include: { author: { select: { id: true, name: true, email: true, profileImage: true } } }
    });
    await reputation.awardAnswerCreated(tx, user.id, created.id);
    return created;
  });

  await notifyQuestionOwner(question, answer);
  const author = {
    id: answer.author.id,
    name: answer.author.name,
    profileImage: answer.author.profileImage
  };
  return { ...answer, author };
}

async function listForQuestion(questionId) {
  const exists = await prisma.question.findUnique({ where: { id: questionId }, select: { id: true } });
  if (!exists) throw new HttpError(404, "Question not found");
  return prisma.answer.findMany({
    where: { questionId },
    orderBy: [{ isAccepted: "desc" }, { createdAt: "asc" }],
    select: answerSelection
  });
}

async function getById(answerId) {
  const answer = await prisma.answer.findUnique({ where: { id: answerId }, select: answerSelection });
  if (!answer) throw new HttpError(404, "Answer not found");
  return answer;
}

async function update(answerId, user, content) {
  const answer = await prisma.answer.findUnique({ where: { id: answerId }, select: { id: true, userId: true } });
  if (!answer) throw new HttpError(404, "Answer not found");
  if (answer.userId !== user.id) throw new HttpError(403, "You can only edit your own answer");
  return prisma.answer.update({
    where: { id: answerId },
    data: { content },
    select: answerSelection
  });
}

async function cleanAnswerReputation(tx, answer) {
  await reputation.removeAnswerReputation(tx, answer.id);
  if (answer.isAccepted) {
    await reputation.updateAcceptedAnswerReputation(tx, answer.questionId, null);
  }
  const votes = await tx.vote.findMany({
    where: { answerId: answer.id },
    select: { id: true }
  });
  for (const vote of votes) {
    await reputation.removeVoteReputation(tx, vote.id);
  }
}

async function remove(answerId, user, admin = false) {
  const answer = await prisma.answer.findUnique({
    where: { id: answerId },
    select: { id: true, userId: true, questionId: true, isAccepted: true }
  });
  if (!answer) throw new HttpError(404, "Answer not found");
  if (!admin && answer.userId !== user.id) throw new HttpError(403, "You can only delete your own answer");

  await prisma.$transaction(async (tx) => {
    await cleanAnswerReputation(tx, answer);
    await tx.answer.delete({ where: { id: answerId } });
  });
}

async function accept(answerId, user) {
  const answer = await prisma.answer.findUnique({
    where: { id: answerId },
    include: { question: { select: { id: true, userId: true, title: true } } }
  });
  if (!answer) throw new HttpError(404, "Answer not found");
  if (answer.question.userId !== user.id) {
    throw new HttpError(403, "Only the question owner can accept an answer");
  }

  const result = await prisma.$transaction(async (tx) => {
    const previous = await tx.answer.findFirst({
      where: { questionId: answer.questionId, isAccepted: true },
      select: { id: true, userId: true }
    });
    if (previous && previous.id === answer.id) {
      return {
        answer: await tx.answer.findUnique({
          where: { id: answer.id },
          include: {
            author: { select: { id: true, name: true, profileImage: true } },
            question: { select: { id: true, title: true } }
          }
        }),
        notify: false
      };
    }

    if (previous) {
      await tx.answer.update({ where: { id: previous.id }, data: { isAccepted: false } });
    }
    const updated = await tx.answer.update({
      where: { id: answer.id },
      data: { isAccepted: true },
      include: {
        author: { select: { id: true, name: true, email: true, profileImage: true } },
        question: { select: { id: true, title: true } }
      }
    });
    await reputation.updateAcceptedAnswerReputation(tx, answer.questionId, answer.userId);
    return { answer: updated, notify: true };
  }, { isolationLevel: "Serializable" });

  if (result.notify) await notifyAnswerAccepted(result.answer);
  if ("email" in result.answer.author) {
    const { email, ...author } = result.answer.author;
    return { ...result.answer, author };
  }
  return result.answer;
}

module.exports = { create, listForQuestion, getById, update, remove, accept, cleanAnswerReputation };
