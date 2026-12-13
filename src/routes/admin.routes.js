const express = require("express");
const { authenticate, allowRoles } = require("../middleware/auth");
const validate = require("../middleware/validate");
const asyncHandler = require("../utils/async-handler");
const schemas = require("../validation/admin");
const commentSchemas = require("../validation/comments");
const controller = require("../controllers/admin.controller");

const router = express.Router();
router.use(authenticate, allowRoles("ADMIN"));

router.get("/users", validate(schemas.listUsers), asyncHandler(controller.users));
router.delete("/users/:id", validate(schemas.userId), asyncHandler(controller.deleteUser));
router.patch("/users/:id/block", validate(schemas.userId), asyncHandler(controller.blockUser));
router.patch("/users/:id/unblock", validate(schemas.userId), asyncHandler(controller.unblockUser));
router.delete("/questions/:id", validate(schemas.userId), asyncHandler(controller.deleteQuestion));
router.delete("/answers/:answerId", validate(schemas.byId), asyncHandler(controller.deleteAnswer));
router.delete("/comments/:commentId", validate(commentSchemas.byId), asyncHandler(controller.deleteComment));
router.get("/statistics", asyncHandler(controller.statistics));
router.get("/reports", validate(schemas.reportList), asyncHandler(controller.reports));
router.patch("/reports/:reportId", validate(schemas.reportUpdate), asyncHandler(controller.updateReport));
router.get("/tags", asyncHandler(controller.tags));
router.post("/tags", validate(schemas.tagCreate), asyncHandler(controller.createTag));
router.patch("/tags/:tagId", validate(schemas.tagUpdate), asyncHandler(controller.updateTag));
router.delete("/tags/:tagId", validate(schemas.tagId), asyncHandler(controller.deleteTag));

module.exports = router;
