const { z, id, requestSchema } = require("./common");

const body = z.object({ voteType: z.enum(["UPVOTE", "DOWNVOTE"]) });

module.exports = {
  vote: requestSchema(body, z.object({ id }), z.object({}))
};
