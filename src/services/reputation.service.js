
async function syncEvent(tx, sourceKey, userId, points, voteId = null) {
  const existing = await tx.reputationEvent.findUnique({
    where: { source_key: sourceKey },
  });

  if (!existing) {
    if (!userId || points === 0) return;

    const result = await tx.reputationEvent.createMany({
      data: [
        {
          source_key: sourceKey,
          user_id: userId,
          points,
          ...(voteId ? { vote_id: voteId } : {}),
        },
      ],
      skipDuplicates: true,
    });

    if (result.count === 1) {
      await tx.user.update({
        where: { id: userId },
        data: { reputation: { increment: points } },
      });
      return;
    }

    const createdEvent = await tx.reputationEvent.findUnique({
      where: { source_key: sourceKey },
    });

    if (!createdEvent) {
      throw new Error("Could not create or retrieve reputation event.");
    }

    return syncEvent(tx, sourceKey, userId, points, voteId);
  }

  const nextUserId = userId || existing.user_id;

  if (existing.user_id === nextUserId) {
    const change = points - existing.points;

    if (change !== 0) {
      await tx.user.update({
        where: { id: existing.user_id },
        data: { reputation: { increment: change } },
      });
    }
  } else {
    if (existing.points !== 0) {
      await tx.user.update({
        where: { id: existing.user_id },
        data: { reputation: { decrement: existing.points } },
      });
    }

    if (points !== 0 && userId) {
      await tx.user.update({
        where: { id: userId },
        data: { reputation: { increment: points } },
      });
    }
  }

  await tx.reputationEvent.update({
    where: { id: existing.id },
    data: {
      user_id: nextUserId,
      points,
      ...(voteId ? { vote_id: voteId } : {}),
    },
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
  return syncEvent(
    tx,
    `vote:${voteId}`,
    recipientUserId,
    voteType === "UPVOTE" ? 2 : -1,
    voteId
  );
}

async function removeVoteReputation(tx, voteId) {
  return syncEvent(tx, `vote:${voteId}`, null, 0);
}

async function updateAcceptedAnswerReputation(
  tx,
  questionId,
  recipientUserId
) {
  return syncEvent(
    tx,
    `accepted:${questionId}`,
    recipientUserId,
    recipientUserId ? 15 : 0
  );
}

export {
  syncEvent,
  awardQuestionAsked,
  awardAnswerCreated,
  removeAnswerReputation,
  removeQuestionReputation,
  updateVoteReputation,
  removeVoteReputation,
  updateAcceptedAnswerReputation,
};
