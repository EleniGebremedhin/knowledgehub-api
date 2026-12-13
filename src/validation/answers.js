const { z, id, requestSchema } = require("./common");

const content = z.string().trim().min(1).max(20000);

module.exports = {
  create: requestSchema(z.object({ content }), z.object({ id }), z.object({})),
  list: requestSchema(z.object({}), z.object({ id }), z.object({})),
  byId: requestSchema(z.object({}), z.object({ answerId: id }), z.object({})),
  update: requestSchema(z.object({ content }), z.object({ answerId: id }), z.object({}))
};
