-- Drop tables in reverse dependency order so this script can be re-run cleanly.
-- favorites and ingredients depend on recipes, and recipes depends on users.
DROP TABLE IF EXISTS favorites;
DROP TABLE IF EXISTS ingredients;
DROP TABLE IF EXISTS recipes;
DROP TABLE IF EXISTS users;

-- 1. USERS table
-- Stores registered accounts. Passwords are NEVER stored in plain text—only bcrypt hashes.
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. RECIPES table
-- Relationship: users 1-to-many recipes (one user can own many recipes).
-- ON DELETE CASCADE ensures that if a user is deleted, their recipes are cleaned up automatically.
CREATE TABLE recipes (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  instructions TEXT NOT NULL,
  prep_time INT CHECK (prep_time >= 0),
  cook_time INT CHECK (cook_time >= 0),
  category VARCHAR(50) NOT NULL,
  difficulty VARCHAR(20) NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  image_url TEXT,
  journal_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index on user_id because almost every recipe query filters by the logged-in user.
-- Without this, Postgres would scan the whole table every time.
CREATE INDEX idx_recipes_user_id ON recipes(user_id);

-- 3. INGREDIENTS table
-- Relationship: recipes 1-to-many ingredients (one recipe has many ingredient rows).
-- Keeping ingredients in their own table lets us search by ingredient name easily.
CREATE TABLE ingredients (
  id SERIAL PRIMARY KEY,
  recipe_id INT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  quantity VARCHAR(50)
);

-- 4. FAVORITES table (join table)
-- Relationship: users many-to-many recipes through favorites.
-- A composite PRIMARY KEY prevents a user from favoriting the same recipe twice.
CREATE TABLE favorites (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id INT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, recipe_id)
);