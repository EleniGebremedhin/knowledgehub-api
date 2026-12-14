const { z, id, pagination, requestSchema } = require("./common");

const tagName = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .transform((value) => value.toLowerCase());

const tagsArray = z
  .array(tagName)
  .min(1)
  .max(5)
  .transform((values) => [...new Set(values)]);

module.exports = {
  list: requestSchema(
    z.object({}),
    z.object({}),
    z.object({
      ...pagination,
      search: z.string().trim().max(200).optional(),
      sort: z.enum(["newest", "popular", "unanswered"]).default("newest"),
    }),
  ),
  byId: requestSchema(z.object({}), z.object({ id }), z.object({})),
  create: requestSchema(
    z.object({
      title: z.string().trim().min(5).max(200),
      description: z.string().trim().min(10).max(10000),
      tags: tagsArray,
    }),
  ),
  update: requestSchema(
    z
      .object({
        title: z.string().trim().min(5).max(200).optional(),
        description: z.string().trim().min(10).max(10000).optional(),
        tags: tagsArray.optional(),
      })
      .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field is required",
      }),
    z.object({ id }),
  ),
};
