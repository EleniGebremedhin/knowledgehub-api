import { Router } from "express";
import { getTags, getTagById } from "../controllers/tagController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Tags
 *   description: Question tag management
 *
 * /api/v1/tags:
 *   get:
 *     summary: Get all tags
 *     tags: [Tags]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Tags retrieved successfully
 *
 * /api/v1/tags/{id}:
 *   get:
 *     summary: Get a tag and its associated questions
 *     tags: [Tags]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Tag retrieved successfully
 *       404:
 *         description: Tag not found
 */

router.get("/", getTags);
router.get("/:id", getTagById);

export default router;
