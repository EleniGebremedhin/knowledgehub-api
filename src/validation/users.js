const { z, requestSchema } = require("./common");

module.exports = {
  updateProfile: requestSchema(
    z.object({
      name: z.string().trim().min(2).max(100).optional(),
      bio: z.string().trim().max(500).nullable().optional(),
      profileImage: z.string().url().nullable().optional()
    }).refine((data) => Object.keys(data).length > 0, {
      message: "At least one field is required"
    })
  )
};
