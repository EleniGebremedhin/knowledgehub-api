const prisma = require("../config/prisma");
const HttpError = require("../utils/http-error");

async function list() {
  const tags = await prisma.tag.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { questions: true } }
    }
  });

  return tags.map((tag) => ({
    id: tag.id,
    name: tag.name,
    createdAt: tag.createdAt,
    questionCount: tag._count.questions
  }));
}

async function getById(tagId) {
  const tag = await prisma.tag.findUnique({
    where: { id: tagId },
    include: {
      questions: {
        include: {
          question: {
            include: {
              author: { select: { id: true, name: true, profileImage: true } }
            }
          }
        }
      }
    }
  });

  if (!tag) {
    throw new HttpError(404, "Tag not found");
  }

  const questions = tag.questions.map((entry) => entry.question);
  return {
    id: tag.id,
    name: tag.name,
    createdAt: tag.createdAt,
    questionCount: questions.length,
    questions
  };
}

module.exports = { list, getById };
