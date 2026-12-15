const multer = require("multer");
const HttpError = require("../utils/http-error");

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    if (allowedTypes.has(file.mimetype)) {
      return callback(null, true);
    }
    return callback(new HttpError(400, "Only JPEG, PNG, and WebP images are allowed"));
  }
});

module.exports = upload;
