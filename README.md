# PHISHY — Quick Execution Guide

## 1. Open the project

Open the terminal and navigate to the project directory:

## 2. Start the server

```bash
npm start
```

If the start script is unavailable, use:

```bash
node server.js
```

Wait until the server displays its running message.

## 3. Open the application

Open your browser and visit:

```text
http://localhost:3000
```

Use the port configured in `server.js` if it is different.

## 4. Stop the server

Press:

```text
Ctrl + C
```

This terminates the running server.

**Remember:**
- `Ctrl + C` → Stops the server.
- `Ctrl + Z` → Suspends the server. It does not terminate it.

If you accidentally press Ctrl+Z:

```bash
jobs
fg
```

Then press Ctrl+C.

## 5. Important database files

| File | Purpose |
|---|---|
| `database/db.js` | Initializes database tables |
| `database/seed.js` | Inserts the 10 sample scenarios |
| `database/reset.js` | Resets data while preserving the admin |
| `database/phishy.db` | Main SQLite database |

**Warning:** Do not run `reset.js` during your demonstration. It deletes user accounts (except the admin), scenarios, and attempts.

## 6. Folder and File Description

### 6.1 public/ — Frontend

Contains all files responsible for the user interface.

**HTML files:** Define the structure of the application pages.

- `index.html` — Landing page.
- `register.html` — User registration.
- `login.html` — Login page.
- `inbox.html` — Displays simulated phishing messages.
- `admin.html` — Administrator dashboard.
- `scenarios.html` — Scenario management.
- `analytics.html` — Displays simulation analytics.
- `dashboard.html` — Displays individual user statistics.
- `learning.html` — Contains cybersecurity awareness lessons.

**css/ — Styling**

Contains CSS files responsible for the appearance and layout of the application.

**js/ — Frontend functionality**

Contains JavaScript files that handle user interactions, API requests, data retrieval and form submissions.

**assets/ — Static resources**

Stores images such as the Phishy logo and hero illustration.

### 6.2 routes/ — Backend Routes

Contains backend API route definitions.

- `auth.js` handles user registration, login, logout and session-related authentication requests.

### 6.3 middleware/ — Access Control

Contains middleware functions used to protect application routes.

- `requireAuth` checks whether a user is logged in.
- `requireAdmin` checks whether the logged-in user has administrator privileges.

Authentication determines who the user is, while authorization determines what the user is allowed to access.

### 6.4 database/ — Database Management

Contains database initialization and management scripts.

| File | Description |
|---|---|
| `db.js` | Creates and initializes database tables |
| `seed.js` | Inserts the 10 sample phishing scenarios |
| `make-admin.js` | Creates or configures the admin account |
| `reset.js` | Resets application data while preserving the admin |
| `phishy.db` | Main SQLite database |
| `phishy-backup-before-reset.db` | Database backup |

### 6.5 server.js — Main Application File

The main entry point of the backend application.

Responsibilities:

1. Initializes the Express application.
2. Configures middleware.
3. Configures session management.
4. Connects to the SQLite database.
5. Registers backend routes.
6. Serves frontend static files.
7. Starts the HTTP server.

### 6.6 package.json — Project Configuration

Contains project information, dependencies and execution scripts.

Important commands:

- `npm start` — Starts the application using Node.js.
- `npm run dev` — Starts the application using Nodemon.

### 6.7 node_modules/ — Dependencies

Contains installed Node.js packages and their dependencies. These packages are installed using npm.

### 6.8 .gitignore — Git Configuration

Specifies files and folders that Git should ignore, such as `node_modules/` and environment files.

---

## 7. Database Structure

Phishy uses SQLite with three main tables: users, scenarios and attempts.

### 7.1 attempts

Stores user responses to simulated scenarios.

Important columns:
- `id`
- `user_id`
- `scenario_id`
- `action`
- `completed_at`

**Database relationships:**

- One user can attempt multiple scenarios.
- One scenario can be attempted by multiple users.
- The attempts table connects users and scenarios.
- A unique constraint on `(user_id, scenario_id)` prevents duplicate attempts by the same user on the same scenario.
