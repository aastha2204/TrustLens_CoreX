import multer from "multer";
import { ALLOWED_MIME_TYPES, MAX_UPLOAD_BYTES } from "../services/mediaChecks.js";

const storage = multer.memoryStorage();

const uploader = multer({
  storage,
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error(
        `Unsupported file type "${file.mimetype}". Allowed: PNG, JPG, JPEG, WEBP, PDF, TXT, MP3, WAV, M4A.`
      );
      err.statusCode = 400;
      return cb(err, false);
    }
    return cb(null, true);
  },
});

export function handleSingleUpload(req, res, next) {
  const middleware = uploader.single("file");
  middleware(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        ok: false,
        error: `File exceeds the maximum allowed size of ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.`,
      });
    }
    return res.status(err.statusCode || 400).json({
      ok: false,
      error: err.message || "Invalid file upload.",
    });
  });
}
