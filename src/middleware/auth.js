const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");
const env = require("../config/env");
const HttpError = require("../utils/http-error");
const asyncHandler = require("../utils/async-handler");

const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.get("authorization") || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Authentication required");
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      throw new HttpError(401, "Invalid or expired access token");
    }
    throw error;
  }

  const userId = payload.sub || payload.userId || payload.id;
  if (typeof userId !== "string") {
    throw new HttpError(401, "Invalid access token");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, isBlocked: true, isVerified: true }
  });
  if (!user || user.isBlocked) {
    throw new HttpError(401, "Account is unavailable");
  }

  req.user = user;
  return next();
});

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, "Insufficient permissions"));
    }
    return next();
  };
}

module.exports = { authenticate, allowRoles };
