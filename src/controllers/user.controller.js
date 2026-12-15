const userService = require("../services/user.service");

async function getProfile(req, res) {
  const user = await userService.getProfile(req.user.id);
  res.json({ data: { user } });
}

async function updateProfile(req, res) {
  const user = await userService.updateProfile(req.user.id, req.validated.body);
  res.json({ data: { user } });
}

async function uploadProfileImage(req, res) {
  const user = await userService.uploadProfileImage(req.user.id, req.file);
  res.json({ data: { user } });
}

module.exports = { getProfile, updateProfile, uploadProfileImage };
