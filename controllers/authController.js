const bcrypt = require('bcrypt');
const db = require('../db');

// Email must contain @ and end with .com (case-insensitive)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.com$/i;

// Strong password: at least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 symbol
const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
// POST /api/auth/register
async function register(req, res) {
  const { name, email, password } = req.body;

  // Server-side validation (never trust client-side validation alone)
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();

 if (!EMAIL_REGEX.test(cleanEmail)) {
  return res
    .status(400)
    .json({ error: 'Please enter a valid email address containing @ and ending with .com.' });
}

if (!STRONG_PASSWORD_REGEX.test(password)) {
  return res.status(400).json({
    error:
      'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.',
  });
}
  // Check if email is already registered (409 Conflict)
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  // Hash the password before storing it. Salt rounds = 10 is standard for bcrypt.
  const passwordHash = await bcrypt.hash(password, 10);

  // Parameterized SQL ($1, $2, $3) protects against SQL injection.
  // RETURNING excludes password_hash so it is never sent back to the client.
  const result = await db.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [cleanName, cleanEmail, passwordHash]
  );

  const user = result.rows[0];

  // Log the user in right away by saving their ID in the server-side session.
  req.session.userId = user.id;

  res.status(201).json({ user });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const cleanEmail = email.trim().toLowerCase();

  const result = await db.query(
    'SELECT id, name, email, password_hash FROM users WHERE email = $1',
    [cleanEmail]
  );

  const user = result.rows[0];

  // Use the SAME generic error message for both "email not found" and "wrong password"
  // so attackers can't guess which emails are registered in our database.
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  // Save only the user's ID in the session. The browser gets an httpOnly cookie
  // containing a signed session ID, not the user data itself.
  req.session.userId = user.id;

  // Return safe user fields only (NEVER password_hash)
  res.status(200).json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  });
}

// POST /api/auth/logout
function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Could not log out. Please try again.' });
    }
    // Clear the session cookie from the browser as well
    res.clearCookie('connect.sid');
    res.status(200).json({ message: 'Logged out successfully.' });
  });
}

// GET /api/auth/me
// The front end calls this on page load to check if someone is currently logged in.
async function getMe(req, res) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated.' });
  }

  const result = await db.query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [req.session.userId]
  );

  const user = result.rows[0];
  if (!user) {
    return res.status(401).json({ error: 'User no longer exists.' });
  }

  res.status(200).json({ user });
}

module.exports = { register, login, logout, getMe };