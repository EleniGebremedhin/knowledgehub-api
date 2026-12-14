const authService = require("../services/auth.service");

async function register(req, res) {
  const data = await authService.register(req.validated.body);
  res.status(201).json({ data });
}

async function login(req, res) {
  const data = await authService.login(req.validated.body);
  res.json({ data });
}

async function logout(req, res) {
  await authService.logout(req.user.id, req.validated.body.refreshToken);
  res.json({ message: "Logged out successfully" });
}

async function me(req, res) {
  res.json({ data: { user: req.user } });
}

module.exports = { register, login, logout, me };
