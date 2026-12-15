const express = require("express");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/tags");
const controller = require("../controllers/tag.controller");

const router = express.Router();

router.get("/", asyncHandler(controller.list));
router.get("/:id", validate(schemas.byId), asyncHandler(controller.get));

module.exports = router;
