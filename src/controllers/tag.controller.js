const tagService = require("../services/tag.service");

async function list(req, res) {
  const tags = await tagService.list();
  res.json({ data: tags });
}

async function get(req, res) {
  const tag = await tagService.getById(req.validated.params.id);
  res.json({ data: tag });
}

module.exports = { list, get };
