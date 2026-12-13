const prisma = require("../config/prisma");
const HttpError = require("../utils/http-error");
const reputation = require("./reputation.service");

async function setVote(targetType, targetId, userId, voteType) {
  if (!["question", "answer"].includes(targetType)) {
    throw new HttpError(400, "Invalid vote target type");
  }

  if (!["UPVOTE", "DOWNVOTE"].includes(voteType)) {
    throw new HttpError(400, "Invalid vote type");
  }

  const targetModel =
    targetType === "question" ? prisma.question : prisma.answer;

  const target = await targetModel.findUnique({
    where: { id: targetId },
    select: { id: true, userId: true }
  });

  if (!target) {
    throw new HttpError(
      404,
      `${targetType === "question" ? "Question" : "Answer"} not found`
    );
  }

  if (target.userId === userId) {
    throw new HttpError(403, "You cannot vote on your own content");
  }

  return prisma.$transaction(async (tx) => {
    const where =
      targetType === "question"
        ? { userId_questionId: { userId, questionId: targetId } }
        : { userId_answerId: { userId, answerId: targetId } };

    const existing = await tx.vote.findUnique({ where });

    const vote = existing
      ? await tx.vote.update({
          where: { id: existing.id },
          data: { voteType }
        })
      : await tx.vote.create({
          data: {
            userId,
            voteType,
            ...(targetType === "question"
              ? { questionId: targetId }
              : { answerId: targetId })
          }
        });

    await reputation.updateVoteReputation(
      tx,
      vote.id,
      target.userId,
      voteType
    );

    const voteCounts = await tx.vote.groupBy({
      by: ["voteType"],
      where:
        targetType === "question"
          ? { questionId: targetId }
          : { answerId: targetId },
      _count: { _all: true }
    });

    const counts = {
      upvotes:
        voteCounts.find((item) => item.voteType === "UPVOTE")?._count._all || 0,
      downvotes:
        voteCounts.find((item) => item.voteType === "DOWNVOTE")?._count._all || 0
    };

    return {
      vote,
      counts: {
        ...counts,
        score: counts.upvotes - counts.downvotes
      }
    };
  }, { isolationLevel: "Serializable" });
}

module.exports = { setVote };