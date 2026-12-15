const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");
const env = require("../config/env");
const HttpError = require("../utils/http-error");
const emailService = require("./email.service");

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  bio: true,
  profileImage: true,
  role: true,
  reputation: true,
  isVerified: true,
  isBlocked: true,
  createdAt: true,
  updatedAt: true
};

function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, userId: user.id, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

async function issueRefreshToken(userId) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({
    data: {
      userId,
      token: hashToken(rawToken),
      expiresAt
    }
  });
  return rawToken;
}

async function register({ name, email, password }) {
  const hashedPassword = await bcrypt.hash(password, 12);
  let user;
  try {
    user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
      select: safeUserSelect
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new HttpError(409, "An account with this email already exists");
    }
    throw error;
  }

  emailService.sendVerificationForUser(user).catch((error) => {
    console.warn("Verification email could not be sent:", error.message);
  });

  const token = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);
  return { user, token, refreshToken };
}

async function login({ email, password }) {
  const userRecord = await prisma.user.findUnique({
    where: { email }
  });
  if (!userRecord) {
    throw new HttpError(401, "Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(password, userRecord.password);
  if (!passwordMatches) {
    throw new HttpError(401, "Invalid email or password");
  }

  if (userRecord.isBlocked) {
    throw new HttpError(403, "Your account has been blocked");
  }

  const { password: _password, ...user } = userRecord;
  const token = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user.id);
  return { user, token, refreshToken };
}

async function logout(userId, refreshToken) {
  const now = new Date();
  if (refreshToken) {
    await prisma.refreshToken.updateMany({
      where: { userId, token: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: now }
    });
    return;
  }

  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: now }
  });
}

module.exports = {
  register,
  login,
  logout,
  signAccessToken
};
