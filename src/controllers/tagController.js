import prisma from "../config/db.js";

export const getTags = async (req, res, next) => {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: {
        name: "asc",
      },
      include: {
        _count: {
          select: {
            question_tags: true,
          },
        },
      },
    });

    const formattedTags = tags.map((tag) => ({
      id: tag.id,
      name: tag.name,
      created_at: tag.created_at,
      question_count: tag._count.question_tags,
    }));

    res.status(200).json({
      status: "success",
      results: formattedTags.length,
      data: {
        tags: formattedTags,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTagById = async (req, res, next) => {
  try {
    const tag = await prisma.tag.findUnique({
      where: {
        id: req.params.id,
      },
      include: {
        question_tags: {
          include: {
            question: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    profile_image: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!tag) {
      return res.status(404).json({
        status: "error",
        message: "Tag not found",
      });
    }

    const questions = tag.question_tags.map((item) => item.question);

    res.status(200).json({
      status: "success",
      data: {
        tag: {
          id: tag.id,
          name: tag.name,
          created_at: tag.created_at,
          question_count: questions.length,
          questions,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
