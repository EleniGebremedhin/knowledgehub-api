const { z, requestSchema } = require("./common");

const emailField = z.string().trim().email().transform((value) => value.toLowerCase());

module.exports = {
  register: requestSchema(z.object({
    name: z.string().trim().min(2).max(100),
    email: emailField,
    password: z.string().min(8).max(72)
  })),
  login: requestSchema(z.object({
    email: emailField,
    password: z.string().min(1)
  })),
  logout: requestSchema(z.object({
    refreshToken: z.string().min(1).optional()
  }))
};
