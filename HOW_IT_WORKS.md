# How Recipe Journal Works

A plain-English guide to the architecture, database, API, security, and front-end of **Recipe Journal**—designed to make the project easy to explain in a viva, presentation, or client handover.

---

## 1. Architecture Overview (Request Lifecycle)

Recipe Journal follows a classic **3-tier MVC-style architecture**:

```text
Browser (HTML / CSS / JS)
   │  fetch() + session cookie (credentials: 'include')
   ▼
Express Server (server.js)
   ├─ Static files (public/)
   ├─ Routes (routes/authRoutes.js, routes/recipeRoutes.js)
   ├─ Middleware (requireAuth.js, errorHandler.js)
   └─ Controllers (authController.js, recipeController.js)
   │  Parameterized SQL queries ($1, $2, ...)
   ▼
PostgreSQL Database (db/index.js)
   ├─ users
   ├─ recipes
   ├─ ingredients
   └─ favorites