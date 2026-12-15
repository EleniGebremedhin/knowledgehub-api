const prisma = require("../config/prisma");
const env = require("../config/env");
const cloudinary = require("../config/cloudinary");
const HttpError = require("../utils/http-error");

const profileFields = {
  id: true,
  name: true,
  email: true,
  bio: true,
  profileImage: true,
  role: true,
  reputation: true,
  isVerified: true,
  createdAt: true,
  updatedAt: true
};

async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: profileFields
  });
  if (!user) {
    throw new HttpError(404, "User not found");
  }
  return user;
}

async function updateProfile(userId, input) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true }
  });
  if (!existing) {
    throw new HttpError(404, "User not found");
  }

  return prisma.user.update({
    where: { id: userId },
    data: input,
    select: profileFields
  });
}

async function uploadProfileImage(userId, file) {
  if (!file) {
    throw new HttpError(400, "Please select an image to upload");
  }

  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new HttpError(503, "Cloudinary image upload is not configured");
  }

  const imageUrl = await new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "knowledgehub/profile-images",
        resource_type: "image"
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result.secure_url);
      }
    );
    uploadStream.end(file.buffer);
  });

  return prisma.user.update({
    where: { id: userId },
    data: { profileImage: imageUrl },
    select: profileFields
  });
}

module.exports = { getProfile, updateProfile, uploadProfileImage };
