const express = require("express");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/votes");
const controller = require("../controllers/vote.controller");

const router = express.Router();

router.post("/questions/:id/vote", authenticate, validate(schemas.vote), asyncHandler(controller.castFor("question")));
router.post("/answers/:id/vote", authenticate, validate(schemas.vote), asyncHandler(controller.castFor("answer")));

module.exports = router;
