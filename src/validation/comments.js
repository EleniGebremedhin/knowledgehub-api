const { z, id, requestSchema } = require("./common");

const createBody = z.object({ content: z.string().trim().min(1).max(5000) });

module.exports = {
  create: requestSchema(createBody, z.object({ id }), z.object({})),
  list: requestSchema(z.object({}), z.object({ id }), z.object({})),
  byId: requestSchema(z.object({}), z.object({ commentId: id }), z.object({})),
  update: requestSchema(createBody, z.object({ commentId: id }), z.object({}))
};
