const { z, id, pagination, requestSchema } = require("./common");

module.exports = {
  list: requestSchema(z.object({}), z.object({}), z.object({
    ...pagination,
    search: z.string().trim().max(200).optional(),
    sort: z.enum(["newest", "popular", "unanswered"]).default("newest")
  })),
  byId: requestSchema(z.object({}), z.object({ id }), z.object({}))
};
