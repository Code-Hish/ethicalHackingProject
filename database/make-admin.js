
const db = require("./db");

// Get the email address from the terminal argument
const email = process.argv[2];

if (!email) {
    console.log("Usage: node database/make-admin.js <email>");
    process.exit(1);
}

// Find the registered user
const user = db.prepare(
    "SELECT id, name, email, role FROM users WHERE email = ?"
).get(email.trim().toLowerCase());

if (!user) {
    console.log("User not found. Register this user first.");
    process.exit(1);
}

// Promote the user to admin
db.prepare(
    "UPDATE users SET role = 'admin' WHERE id = ?"
).run(user.id);

console.log(`${user.email} is now an admin.`);

db.close();
