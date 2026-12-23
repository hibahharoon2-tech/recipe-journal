// Custom middleware to protect routes that require a logged-in user.
// Express runs this function BEFORE the controller.
function requireAuth(req, res, next) {
  // When a user logs in, we save req.session.userId.
  // If it doesn't exist, they aren't logged in—stop the request here with 401.
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  // User is authenticated; hand control to the next middleware or controller.
  next();
}

module.exports = requireAuth;