import { z } from "zod";
import prisma from "../config/db.js";
import cloudinary from "../config/cloudinary.js";

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    bio: z.string().trim().max(500).nullable().optional(),
    profile_image: z.string().url().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

const profileFields = {
  id: true,
  name: true,
  email: true,
  bio: true,
  profile_image: true,
  role: true,
  reputation: true,
  is_verified: true,
  created_at: true,
  updated_at: true,
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: profileFields,
    });

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  const validation = updateProfileSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      status: "error",
      message: "Invalid profile data",
      errors: validation.error.issues,
    });
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: validation.data,
      select: profileFields,
    });

    res.status(200).json({
      status: "success",
      message: "Profile updated successfully",
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

export const uploadProfileImage = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      status: "error",
      message: "Please select an image to upload",
    });
  }

  try {
    const imageUrl = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "knowledgehub/profile-images",
          resource_type: "image",
        },
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result.secure_url);
          }
        },
      );

      uploadStream.end(req.file.buffer);
    });

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        profile_image: imageUrl,
      },
      select: profileFields,
    });

    res.status(200).json({
      status: "success",
      message: "Profile image uploaded successfully",
      data: { user },
    });
  } catch (error) {
    console.error("Profile image upload failed:", error);
    next(error);
  }
};
