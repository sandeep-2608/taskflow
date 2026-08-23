// Centralized error handler to keep error responses consistent
export function errorHandler(err, req, res, next) {
  // eslint-disable-line no-unused-vars
  console.error("Unhandled error", err);
  const status = err.status || 500;
  const code = err.code || "INTERNAL_ERROR";

  res.status(status).json({
    error: err.message || "Internal Server Error",
    code,
    details: err.details || {},
  });
}
