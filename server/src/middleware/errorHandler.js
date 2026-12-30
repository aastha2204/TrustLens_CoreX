export function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = Number(err.statusCode || err.status) || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error("[server] Unhandled error:", err);
  }

  res.status(statusCode).json({
    ok: false,
    error: isServerError
      ? "Internal server error"
      : err.message || "Unexpected error",
  });
}
