import { Router } from "express";
import {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
} from "../controllers/questionController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);


/**
 * @swagger
 * tags:
 *   name: Questions
 *   description: Question management
 *
 * /api/v1/questions:
 *   post:
 *     summary: Create a question
 *     tags: [Questions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *               - tags
 *             properties:
 *               title:
 *                 type: string
 *                 example: How does JWT authentication work?
 *               description:
 *                 type: string
 *                 example: I want to understand JWT authentication in Express.
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: [nodejs, jwt]
 *     responses:
 *       201:
 *         description: Question created successfully
 *       400:
 *         description: Invalid question data
 *   get:
 *     summary: Get all questions
 *     tags: [Questions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Questions retrieved successfully
 */

/**
 * @swagger
 * /api/v1/questions/{id}:
 *   get:
 *     summary: Get a question by ID
 *     tags: [Questions]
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
 *         description: Question retrieved successfully
 *       400:
 *         description: Invalid question ID
 *       404:
 *         description: Question not found
 *   patch:
 *     summary: Update your own question
 *     tags: [Questions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Question updated successfully
 *       400:
 *         description: Invalid question data or ID
 *       403:
 *         description: Not the question owner
 *       404:
 *         description: Question not found
 *   delete:
 *     summary: Delete your own question
 *     tags: [Questions]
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
 *         description: Question deleted successfully
 *       400:
 *         description: Invalid question ID
 *       403:
 *         description: Not the question owner
 *       404:
 *         description: Question not found
 */

router.route("/").post(createQuestion).get(getQuestions);

router
  .route("/:id")
  .get(getQuestionById)
  .patch(updateQuestion)
  .delete(deleteQuestion);

export default router;
