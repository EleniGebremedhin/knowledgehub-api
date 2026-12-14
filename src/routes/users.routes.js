const express = require("express");
const { authenticate } = require("../middleware/auth");
const validate = require("../middleware/validate");
const upload = require("../middleware/upload");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/users");
const controller = require("../controllers/user.controller");

const router = express.Router();
router.use(authenticate);

router.get("/profile", asyncHandler(controller.getProfile));
router.patch("/profile", validate(schemas.updateProfile), asyncHandler(controller.updateProfile));
router.patch("/profile/image", upload.single("image"), asyncHandler(controller.uploadProfileImage));

module.exports = router;
