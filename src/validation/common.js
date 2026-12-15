const { z } = require("zod");

const id = z.string().uuid();
const pagination = {
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
};

const requestSchema = (body, params, query) => z.object({
  body: body || z.object({}),
  params: params || z.object({}),
  query: query || z.object({})
});

module.exports = { z, id, pagination, requestSchema };
