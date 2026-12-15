async function syncEvent(tx, sourceKey, userId, points, voteId = null) {
  const existing = await tx.reputationEvent.findUnique({ where: { sourceKey } });

  if (!existing) {
    if (!userId || points === 0) return;
    const result = await tx.reputationEvent.createMany({
      data: [{ sourceKey, userId, points, ...(voteId ? { voteId } : {}) }],
      skipDuplicates: true
    });
    if (result.count === 1) {
      await tx.user.update({ where: { id: userId }, data: { reputation: { increment: points } } });
      return;
    }

    return syncEvent(tx, sourceKey, userId, points);
  }

  const nextUserId = userId || existing.userId;
  if (existing.userId === nextUserId) {
    const change = points - existing.points;
    if (change !== 0) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { reputation: { increment: change } }
      });
    }
  } else {
    if (existing.points !== 0) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { reputation: { decrement: existing.points } }
      });
    }
    if (points !== 0 && userId) {
      await tx.user.update({
        where: { id: userId },
        data: { reputation: { increment: points } }
      });
    }
  }

  await tx.reputationEvent.update({
    where: { id: existing.id },
    data: { userId: nextUserId, points, ...(voteId ? { voteId } : {}) }
  });
}

async function awardQuestionAsked(tx, userId, questionId) {
  return syncEvent(tx, `question:${questionId}`, userId, 5);
}

async function awardAnswerCreated(tx, userId, answerId) {
  return syncEvent(tx, `answer:${answerId}`, userId, 10);
}

async function removeAnswerReputation(tx, answerId) {
  return syncEvent(tx, `answer:${answerId}`, null, 0);
}

async function removeQuestionReputation(tx, questionId) {
  return syncEvent(tx, `question:${questionId}`, null, 0);
}

async function updateVoteReputation(tx, voteId, recipientUserId, voteType) {
  return syncEvent(tx, `vote:${voteId}`, recipientUserId, voteType === "UPVOTE" ? 2 : -1, voteId);
}

async function removeVoteReputation(tx, voteId) {
  return syncEvent(tx, `vote:${voteId}`, null, 0);
}

async function updateAcceptedAnswerReputation(tx, questionId, recipientUserId) {
  return syncEvent(tx, `accepted:${questionId}`, recipientUserId, recipientUserId ? 15 : 0);
}

module.exports = {
  syncEvent,
  awardQuestionAsked,
  awardAnswerCreated,
  removeAnswerReputation,
  removeQuestionReputation,
  updateVoteReputation,
  removeVoteReputation,
  updateAcceptedAnswerReputation
};
