const express = require("express");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/comments");
const controller = require("../controllers/comment.controller");

const router = express.Router();

router.post("/questions/:id/comments", authenticate, validate(schemas.create), asyncHandler(controller.createFor("question")));
router.get("/questions/:id/comments", validate(schemas.list), asyncHandler(controller.listFor("question")));
router.post("/answers/:id/comments", authenticate, validate(schemas.create), asyncHandler(controller.createFor("answer")));
router.get("/answers/:id/comments", validate(schemas.list), asyncHandler(controller.listFor("answer")));
router.patch("/comments/:commentId", authenticate, validate(schemas.update), asyncHandler(controller.update));
router.delete("/comments/:commentId", authenticate, validate(schemas.byId), asyncHandler(controller.remove));

module.exports = router;
