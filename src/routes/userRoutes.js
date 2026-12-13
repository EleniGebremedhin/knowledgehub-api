import { Router } from "express";
import {
  getProfile,
  updateProfile,
  uploadProfileImage,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = Router();

router.use(protect);

router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.patch("/profile/image", upload.single("image"), uploadProfileImage);

export default router;
