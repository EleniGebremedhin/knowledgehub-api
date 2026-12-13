const express = require("express");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/questions");
const controller = require("../controllers/question.controller");

const router = express.Router();

router.get("/questions", validate(schemas.list), asyncHandler(controller.list));
router.get("/questions/:id", validate(schemas.byId), asyncHandler(controller.get));

module.exports = router;
