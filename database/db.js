
const Database = require("better-sqlite3");
const path = require("path");

// Create or connect to the database
const db = new Database(
    path.join(__dirname, "phishy.db")
);

// Enable foreign key constraints
db.pragma("foreign_keys = ON");

// Create tables
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scenarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        sender TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        explanation TEXT NOT NULL,
        difficulty TEXT DEFAULT 'beginner',
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        scenario_id INTEGER NOT NULL,
        action TEXT NOT NULL,
        completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (scenario_id) REFERENCES scenarios(id)
    );
`);

// Ensure the role column exists for older databases
const userColumns = db.prepare("PRAGMA table_info(users)").all();

if (!userColumns.some(column => column.name === "role")) {
    db.exec(`
        ALTER TABLE users
        ADD COLUMN role TEXT NOT NULL DEFAULT 'user'
    `);
}

// Remove duplicate attempts, keeping the earliest response
db.exec(`
    DELETE FROM attempts
    WHERE id NOT IN (
        SELECT MIN(id)
        FROM attempts
        GROUP BY user_id, scenario_id
    );
`);

// Enforce one attempt per user per scenario
db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS
    idx_unique_user_scenario
    ON attempts (user_id, scenario_id);
`);

console.log("Phishy database initialized successfully!");

module.exports = db;
