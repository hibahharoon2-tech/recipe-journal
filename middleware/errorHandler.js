// Global error-handling middleware (always has 4 parameters: err, req, res, next).
// Express 5 automatically forwards rejected promises from async routes here.
function errorHandler(err, req, res, next) {
  console.error(err);

  // Never leak stack traces or internal DB details to the browser in production.
  const status = err.status || 500;
  const message =
    status === 500 ? 'Something went wrong on the server.' : err.message;

  res.status(status).json({ error: message });
}

module.exports = errorHandler;