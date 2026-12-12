import { Router } from "express";
import { getTags, getTagById } from "../controllers/tagController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.get("/", getTags);
router.get("/:id", getTagById);

export default router;
