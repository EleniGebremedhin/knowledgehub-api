import { z } from "zod";
import prisma from "../config/db.js";

const createQuestionSchema = z.object({
  title: z.string().trim().min(10).max(200),
  description: z.string().trim().min(20),
  tags: z
    .array(z.string().trim().min(1).max(30))
    .min(1)
    .transform((tags) => [...new Set(tags.map((tag) => tag.toLowerCase()))]),
});

const updateQuestionSchema = z
  .object({
    title: z.string().trim().min(10).max(200).optional(),
    description: z.string().trim().min(20).optional(),
    tags: z
      .array(z.string().trim().min(1).max(30))
      .min(1)
      .transform((tags) => [...new Set(tags.map((tag) => tag.toLowerCase()))])
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

const questionDetails = {
  user: {
    select: {
      id: true,
      name: true,
      profile_image: true,
    },
  },
  question_tags: {
    include: {
      tag: true,
    },
  },
};

const validateQuestionId = (id, res) => {
  const validation = z.string().uuid().safeParse(id);

  if (!validation.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid question ID",
    });

    return null;
  }

  return validation.data;
};

export const createQuestion = async (req, res, next) => {
  const validation = createQuestionSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      status: "error",
      message: "Invalid question data",
      errors: validation.error.issues,
    });
  }

  try {
    const { title, description, tags } = validation.data;

    const question = await prisma.question.create({
      data: {
        title,
        description,
        user_id: req.user.id,
        question_tags: {
          create: tags.map((name) => ({
            tag: {
              connectOrCreate: {
                where: { name },
                create: { name },
              },
            },
          })),
        },
      },
      include: questionDetails,
    });

    res.status(201).json({
      status: "success",
      message: "Question created successfully",
      data: { question },
    });
  } catch (error) {
    next(error);
  }
};

export const getQuestions = async (req, res, next) => {
  try {
    const questions = await prisma.question.findMany({
      orderBy: { created_at: "desc" },
      include: questionDetails,
    });

    res.status(200).json({
      status: "success",
      results: questions.length,
      data: { questions },
    });
  } catch (error) {
    next(error);
  }
};

export const getQuestionById = async (req, res, next) => {
  const questionId = validateQuestionId(req.params.id, res);

  if (!questionId) return;
  try {
    const question = await prisma.question.findUnique({
      where: { id: questionId },
      include: questionDetails,
    });

    if (!question) {
      return res.status(404).json({
        status: "error",
        message: "Question not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: { question },
    });
  } catch (error) {
    next(error);
  }
};

export const updateQuestion = async (req, res, next) => {
  const validation = updateQuestionSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      status: "error",
      message: "Invalid question data",
      errors: validation.error.issues,
    });
  }
  const questionId = validateQuestionId(req.params.id, res);

  if (!questionId) return;

  try {
    const existingQuestion = await prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!existingQuestion) {
      return res.status(404).json({
        status: "error",
        message: "Question not found",
      });
    }

    if (existingQuestion.user_id !== req.user.id) {
      return res.status(403).json({
        status: "error",
        message: "You can only update your own questions",
      });
    }

    const { title, description, tags } = validation.data;

    const updateData = {};

    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;

    if (tags !== undefined) {
      updateData.question_tags = {
        deleteMany: {},
        create: tags.map((name) => ({
          tag: {
            connectOrCreate: {
              where: { name },
              create: { name },
            },
          },
        })),
      };
    }

    const question = await prisma.question.update({
      where: { id: questionId },
      data: updateData,
      include: questionDetails,
    });

    res.status(200).json({
      status: "success",
      message: "Question updated successfully",
      data: { question },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteQuestion = async (req, res, next) => {
  const questionId = validateQuestionId(req.params.id, res);

  if (!questionId) return;
  try {
    const question = await prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!question) {
      return res.status(404).json({
        status: "error",
        message: "Question not found",
      });
    }

    if (question.user_id !== req.user.id) {
      return res.status(403).json({
        status: "error",
        message: "You can only delete your own questions",
      });
    }

    await prisma.question.delete({
      where: { id: questionId },
    });

    res.status(200).json({
      status: "success",
      message: "Question deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
