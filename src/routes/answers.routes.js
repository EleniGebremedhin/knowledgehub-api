const express = require("express");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/answers");
const controller = require("../controllers/answer.controller");

const router = express.Router();

router.post("/questions/:id/answers", authenticate, validate(schemas.create), asyncHandler(controller.create));
router.get("/questions/:id/answers", validate(schemas.list), asyncHandler(controller.list));
router.get("/answers/:answerId", validate(schemas.byId), asyncHandler(controller.get));
router.patch("/answers/:answerId", authenticate, validate(schemas.update), asyncHandler(controller.update));
router.delete("/answers/:answerId", authenticate, validate(schemas.byId), asyncHandler(controller.remove));
router.patch("/answers/:answerId/accept", authenticate, validate(schemas.byId), asyncHandler(controller.accept));

module.exports = router;
