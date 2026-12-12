
const db = require("./db");

// Make sure exactly one admin account exists
const admins = db.prepare(
    "SELECT id, name, email FROM users WHERE role = 'admin'"
).all();

if (admins.length !== 1) {
    console.error("Reset cancelled: Expected exactly one admin account.");
    db.close();
    process.exit(1);
}

console.log("Preserving admin account:", admins[0].email);

const resetDatabase = db.transaction(() => {

    // Delete all previous attempts
    db.prepare("DELETE FROM attempts").run();

    // Delete all previous scenarios
    db.prepare("DELETE FROM scenarios").run();

    // Delete all users except the admin
    db.prepare("DELETE FROM users WHERE role != 'admin'").run();

    // Reset scenario and attempt ID counters
    db.prepare(`
        DELETE FROM sqlite_sequence
        WHERE name IN ('attempts', 'scenarios')
    `).run();

});

try {
    resetDatabase();

    console.log("\nDatabase reset successful!");
    console.log("Admin account preserved.");
    console.log("Old users, scenarios and attempts deleted.");

    const remainingUsers = db.prepare(
        "SELECT id, name, email, role FROM users"
    ).all();

    console.table(remainingUsers);

} catch (error) {
    console.error("Database reset failed:", error);
} finally {
    db.close();
}
