const express = require("express");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/auth");
const controller = require("../controllers/auth.controller");

const router = express.Router();

router.post("/register", validate(schemas.register), asyncHandler(controller.register));
router.post("/login", validate(schemas.login), asyncHandler(controller.login));
router.post("/logout", authenticate, validate(schemas.logout), asyncHandler(controller.logout));
router.get("/me", authenticate, asyncHandler(controller.me));

module.exports = router;
