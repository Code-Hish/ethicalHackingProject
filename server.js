
const express = require("express");
const path = require("path");
const session = require("express-session");
const db = require("./database/db");
const authRoutes = require("./routes/auth");
const {
    requireAuth,
    requireAdmin
} = require("./middleware/auth");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
    name: "phishy.sid",
    secret: process.env.SESSION_SECRET || "phishy-development-secret-change-this",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false, // Set true when deployed with HTTPS
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 2
    }
}));

// Protect the inbox page
app.get("/inbox.html", requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, "public", "inbox.html"));
});

// Protect the admin dashboard
app.get("/admin.html", requireAuth, requireAdmin, (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "admin.html")
    );
});

// Serve other frontend files
app.use(express.static(path.join(__dirname, "public")));

// Authentication routes
app.use("/api/auth", authRoutes);

// Test API
app.get("/api/status", (req, res) => {
    res.json({
        status: "success",
        message: "Phishy server and database are running!"
    });
});

// Get active phishing scenarios
app.get("/api/scenarios", (req, res) => {
    const scenarios = db.prepare(`
        SELECT id, title, sender, subject, message,
               explanation, difficulty
        FROM scenarios
        WHERE is_active = 1
    `).all();

    res.json(scenarios);
});

app.get("/api/protected", requireAuth, (req, res) => {
    res.json({
        message: "You have successfully accessed a protected route!",
        user: req.session.user
    });
});

app.get("/api/admin/test", requireAuth, requireAdmin, (req, res) => {
    res.json({
        message: "Welcome, Administrator!",
        user: req.session.user
    });
});


// Get admin dashboard statistics
app.get("/api/admin/stats", requireAuth, requireAdmin, (req, res) => {

    const totalUsers = db.prepare(`
        SELECT COUNT(*) AS count
        FROM users
    `).get().count;

    const totalScenarios = db.prepare(`
        SELECT COUNT(*) AS count
        FROM scenarios
        WHERE is_active = 1
    `).get().count;

    const totalAttempts = db.prepare(`
        SELECT COUNT(*) AS count
        FROM attempts
    `).get().count;

    res.json({
        totalUsers,
        totalScenarios,
        totalAttempts
    });
});


// Get dashboard statistics for the logged-in user
app.get("/api/user/dashboard", requireAuth, (req, res) => {

    try {
        const stats = db.prepare(`
            SELECT
                COUNT(*) AS totalAttempts,

                COALESCE(SUM(
                    CASE
                        WHEN action IN ('ignore', 'report') THEN 1
                        ELSE 0
                    END
                ), 0) AS safeDecisions,

                COALESCE(SUM(
                    CASE
                        WHEN action = 'click' THEN 1
                        ELSE 0
                    END
                ), 0) AS riskyDecisions

            FROM attempts
            WHERE user_id = ?
        `).get(req.session.user.id);

        res.json({
            user: {
                name: req.session.user.name
            },
            stats
        });

    } catch (error) {
        console.error("User dashboard error:", error);

        res.status(500).json({
            message: "Could not load dashboard statistics."
        });
    }

});

app.get("/dashboard.html", requireAuth, (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "dashboard.html")
    );
});

// Create a new phishing scenario
app.post("/api/admin/scenarios", requireAuth, requireAdmin, (req, res) => {

    const {
        title,
        sender,
        subject,
        message,
        explanation,
        difficulty
    } = req.body;

    // Validate required fields
    if (!title || !sender || !subject || !message || !explanation) {
        return res.status(400).json({
            message: "All scenario fields are required."
        });
    }

    const allowedDifficulties = ["beginner", "intermediate", "advanced"];

    if (!allowedDifficulties.includes(difficulty || "beginner")) {
        return res.status(400).json({
            message: "Invalid difficulty level."
        });
    }

    try {
        const result = db.prepare(`
            INSERT INTO scenarios
            (title, sender, subject, message, explanation, difficulty)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            title.trim(),
            sender.trim(),
            subject.trim(),
            message.trim(),
            explanation.trim(),
            difficulty || "beginner"
        );

        res.status(201).json({
            message: "Scenario created successfully.",
            scenarioId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Scenario creation error:", error);

        res.status(500).json({
            message: "Could not create scenario."
        });
    }
});

// Get all scenarios for admin management
app.get("/api/admin/scenarios", requireAuth, requireAdmin, (req, res) => {
    try {
        const scenarios = db.prepare(`
            SELECT
                id,
                title,
                sender,
                subject,
                explanation,
                difficulty,
                is_active,
                created_at
            FROM scenarios
            ORDER BY created_at DESC
        `).all();

        res.json(scenarios);

    } catch (error) {
        console.error("Fetch scenarios error:", error);

        res.status(500).json({
            message: "Could not fetch scenarios."
        });
    }
});

// Get the logged-in user's previous attempts
app.get("/api/my-attempts", requireAuth, (req, res) => {

    const attempts = db.prepare(`
        SELECT scenario_id, action, completed_at
        FROM attempts
        WHERE user_id = ?
    `).all(req.session.user.id);

    res.json(attempts);

});

// Save a user's interaction with a phishing scenario
app.post("/api/attempts", requireAuth, (req, res) => {

    const { scenarioId, action } = req.body;

    if (!Number.isInteger(scenarioId) || scenarioId <= 0) {
        return res.status(400).json({
            message: "Invalid scenario ID."
        });
    }

    const allowedActions = ["click", "ignore", "report"];

    if (!allowedActions.includes(action)) {
        return res.status(400).json({
            message: "Invalid action."
        });
    }

    try {

        const scenario = db.prepare(`
            SELECT id
            FROM scenarios
            WHERE id = ? AND is_active = 1
        `).get(scenarioId);

        if (!scenario) {
            return res.status(404).json({
                message: "Scenario not found or inactive."
            });
        }

        db.prepare(`
            INSERT INTO attempts (user_id, scenario_id, action)
            VALUES (?, ?, ?)
        `).run(
            req.session.user.id,
            scenarioId,
            action
        );

        return res.status(201).json({
            message: "Your interaction has been recorded."
        });

    } catch (error) {

        // The unique database index rejects duplicate attempts
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "You have already responded to this scenario."
            });
        }

        console.error("Attempt recording error:", error);

        return res.status(500).json({
            message: "Could not record your interaction."
        });

    }

});


// Get analytics statistics
app.get("/api/admin/analytics", requireAuth, requireAdmin, (req, res) => {

    try {

        const totalAttempts = db.prepare(`
            SELECT COUNT(*) AS count
            FROM attempts
        `).get().count;

        const reportedAttempts = db.prepare(`
            SELECT COUNT(*) AS count
            FROM attempts
            WHERE action = 'report'
        `).get().count;

        const clickedAttempts = db.prepare(`
            SELECT COUNT(*) AS count
            FROM attempts
            WHERE action = 'click'
        `).get().count;

        const ignoredAttempts = db.prepare(`
            SELECT COUNT(*) AS count
            FROM attempts
            WHERE action = 'ignore'
        `).get().count;

        res.json({
            totalAttempts,
            reportedAttempts,
            clickedAttempts,
            ignoredAttempts
        });

    } catch (error) {

        console.error("Analytics error:", error);

        res.status(500).json({
            message: "Could not fetch analytics."
        });

    }

});

// Simulation performance by scenario
app.get("/api/admin/scenario-performance",
    requireAuth,
    requireAdmin,
    (req, res) => {
        try {
            const performance = db.prepare(`
                SELECT
                    scenarios.id,
                    scenarios.title,
                    SUM(CASE WHEN attempts.action = 'click'
                        THEN 1 ELSE 0 END) AS clicked,
                    SUM(CASE WHEN attempts.action = 'ignore'
                        THEN 1 ELSE 0 END) AS ignored,
                    SUM(CASE WHEN attempts.action = 'report'
                        THEN 1 ELSE 0 END) AS reported
                FROM scenarios
                LEFT JOIN attempts
                    ON scenarios.id = attempts.scenario_id
                GROUP BY scenarios.id
                ORDER BY scenarios.id
            `).all();

            res.json(performance);

        } catch (error) {
            console.error("Performance error:", error);

            res.status(500).json({
                message: "Could not fetch performance data."
            });
        }
    }
);

// Deactivate a scenario
app.delete(
    "/api/admin/scenarios/:id",
    requireAuth,
    requireAdmin,
    (req, res) => {
        try {
            const scenarioId = Number(req.params.id);

            if (!Number.isInteger(scenarioId) || scenarioId <= 0) {
                return res.status(400).json({
                    message: "Invalid scenario ID."
                });
            }

            const result = db.prepare(`
                UPDATE scenarios
                SET is_active = 0
                WHERE id = ? AND is_active = 1
            `).run(scenarioId);

            if (result.changes === 0) {
                return res.status(404).json({
                    message: "Scenario not found or already inactive."
                });
            }

            res.json({
                message: "Scenario deactivated successfully."
            });

        } catch (error) {
            console.error("Scenario deletion error:", error);

            res.status(500).json({
                message: "Could not delete scenario."
            });
        }
    }
);

// Restore an inactive scenario
app.patch(
    "/api/admin/scenarios/:id/restore",
    requireAuth,
    requireAdmin,
    (req, res) => {
        try {
            const scenarioId = Number(req.params.id);

            if (!Number.isInteger(scenarioId) || scenarioId <= 0) {
                return res.status(400).json({
                    message: "Invalid scenario ID."
                });
            }

            const result = db.prepare(`
                UPDATE scenarios
                SET is_active = 1
                WHERE id = ? AND is_active = 0
            `).run(scenarioId);

            if (result.changes === 0) {
                return res.status(404).json({
                    message: "Inactive scenario not found."
                });
            }

            res.json({
                message: "Scenario restored successfully."
            });

        } catch (error) {
            console.error("Restore error:", error);

            res.status(500).json({
                message: "Could not restore scenario."
            });
        }
    }
);

// Start server
app.listen(PORT, () => {
    console.log(`Phishy running at http://localhost:${PORT}`);
});
