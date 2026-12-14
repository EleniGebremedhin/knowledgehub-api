const { z, id, requestSchema } = require("./common");

module.exports = {
  byId: requestSchema(z.object({}), z.object({ id }), z.object({}))
};
