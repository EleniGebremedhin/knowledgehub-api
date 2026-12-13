const express = require("express");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/reports");
const controller = require("../controllers/report.controller");

const router = express.Router();

router.post("/reports", authenticate, validate(schemas.create), asyncHandler(controller.create));

module.exports = router;
