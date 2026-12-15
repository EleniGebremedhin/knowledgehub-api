const { z, id, pagination, requestSchema } = require("./common");

const listQuery = z.object({ ...pagination });

module.exports = {
  listUsers: requestSchema(z.object({}), z.object({}), listQuery),
  userId: requestSchema(z.object({}), z.object({ id }), z.object({})),
  reportList: requestSchema(z.object({}), z.object({}), z.object({
    ...pagination,
    status: z.enum(["PENDING", "REVIEWED", "RESOLVED", "DISMISSED"]).optional()
  })),
  reportUpdate: requestSchema(
    z.object({ status: z.enum(["PENDING", "REVIEWED", "RESOLVED", "DISMISSED"]) }),
    z.object({ reportId: id }),
    z.object({})
  ),
  tagCreate: requestSchema(z.object({ name: z.string().trim().min(1).max(50) }), z.object({}), z.object({})),
  tagId: requestSchema(z.object({}), z.object({ tagId: id }), z.object({})),
  tagUpdate: requestSchema(
    z.object({ name: z.string().trim().min(1).max(50) }),
    z.object({ tagId: id }),
    z.object({})
  )
};
