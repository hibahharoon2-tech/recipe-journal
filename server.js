require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const db = require('./db');
const authRoutes = require('./routes/authRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const errorHandler = require('./middleware/errorHandler');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Render sits behind a reverse proxy. Telling Express to trust the first proxy
// allows secure cookies to work properly over HTTPS in production.
app.set('trust proxy', 1);

// CORS (Cross-Origin Resource Sharing) tells the browser which front-end origins
// are allowed to call this API. credentials: true allows session cookies to be sent.
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

// Parse incoming JSON request bodies
app.use(express.json());
// Serve static front-end files from the public/ folder
app.use(express.static(path.join(__dirname, 'public')));

// Why sessions instead of JWT?
// - Sessions can be instantly revoked on the server when a user logs out.
// - The session ID lives in an httpOnly cookie, so JavaScript can't read or steal it (protects against XSS).
// - For a single-server university web app, cookie-based sessions are simpler and safer to manage.
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev_fallback_secret_change_me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // Prevents client-side JS (document.cookie) from reading the cookie
      sameSite: 'lax', // Helps protect against CSRF while still allowing normal link navigation
      secure: isProduction, // Only send cookie over HTTPS in production
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    },
  })
);

// Health check
app.get('/api/health', async (req, res) => {
  const result = await db.query('SELECT NOW() AS time');
  res.json({ status: 'ok', database: 'connected', time: result.rows[0].time });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipeRoutes);

// Express 5 wildcard syntax for unknown routes
// Express 5 wildcard: return JSON 404 for unknown API routes, 404.html for page routes
app.all('/{*splat}', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// Global error handler (must be registered last)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});