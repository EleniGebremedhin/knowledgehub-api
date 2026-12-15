const express = require("express");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/questions");
const controller = require("../controllers/question.controller");

const router = express.Router();

router.get("/questions", validate(schemas.list), asyncHandler(controller.list));
router.get("/questions/:id", validate(schemas.byId), asyncHandler(controller.get));
router.post("/questions", authenticate, validate(schemas.create), asyncHandler(controller.create));
router.patch("/questions/:id", authenticate, validate(schemas.update), asyncHandler(controller.update));
router.delete("/questions/:id", authenticate, validate(schemas.byId), asyncHandler(controller.remove));

module.exports = router;
