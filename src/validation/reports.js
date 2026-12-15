const { z, id, requestSchema } = require("./common");

module.exports = {
  create: requestSchema(z.object({
    aboutUserId: id.optional(),
    questionId: id.optional(),
    answerId: id.optional(),
    commentId: id.optional(),
    reason: z.string().trim().min(5).max(2000)
  }).refine((value) =>
    Boolean(value.aboutUserId || value.questionId || value.answerId || value.commentId),
  "A report must identify at least one target"), z.object({}), z.object({}))
};
