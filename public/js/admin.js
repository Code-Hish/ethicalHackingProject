
let actionChart = null;
let scenarioPerformanceChart = null;

// Run when the page has loaded
document.addEventListener("DOMContentLoaded", () => {

    // Dashboard
    if (document.getElementById("totalUsers")) {
        loadDashboardStats();
    }

    // Scenarios page
    if (document.getElementById("activeScenarioList")) {
        loadScenarios();
    }

    // Analytics page
    if (document.getElementById("analyticsAttempts")) {
        loadAnalytics();
    }

    if (document.getElementById("scenarioPerformanceChart")) {
        loadScenarioPerformance();
    }

    // Scenario form
    const scenarioForm = document.getElementById("scenarioForm");

    if (scenarioForm) {
        scenarioForm.addEventListener("submit", handleScenarioSubmit);
    }

    // Deactivate and Restore buttons
    document.addEventListener("click", handleScenarioAction);

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
            try {
                const response = await fetch("/api/auth/logout", {
                    method: "POST"
                });

                if (!response.ok) {
                    throw new Error("Logout failed.");
                }

                window.location.href = "login.html";

            } catch (error) {
                console.error("Logout error:", error);
                alert("Could not log out. Please try again.");
            }
        });
    }
});


// ========================================
// DASHBOARD STATISTICS
// ========================================

async function loadDashboardStats() {
    try {
        const response = await fetch("/api/admin/stats");

        if (!response.ok) {
            throw new Error("Unable to load dashboard statistics.");
        }

        const data = await response.json();

        document.getElementById("totalUsers").textContent =
            data.totalUsers;

        document.getElementById("totalScenarios").textContent =
            data.totalScenarios;

        document.getElementById("totalAttempts").textContent =
            data.totalAttempts;

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}


// ========================================
// CREATE SCENARIO
// ========================================

async function handleScenarioSubmit(event) {
    event.preventDefault();

    const scenarioForm = event.target;
    const statusMessage = document.getElementById("scenarioStatus");
    const submitButton = scenarioForm.querySelector("button");

    const scenarioData = {
        title: document.getElementById("scenarioTitle").value.trim(),
        sender: document.getElementById("scenarioSender").value.trim(),
        subject: document.getElementById("scenarioSubject").value.trim(),
        difficulty: document.getElementById("scenarioDifficulty").value,
        message: document.getElementById("scenarioBody").value.trim(),
        explanation: document.getElementById("scenarioExplanation").value.trim()
    };

    submitButton.disabled = true;
    submitButton.textContent = "Creating...";

    try {
        const response = await fetch("/api/admin/scenarios", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(scenarioData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not create scenario.");
        }

        statusMessage.textContent = data.message;
        statusMessage.style.color = "#36d9ed";

        scenarioForm.reset();

        // Refresh scenarios if the list exists
        if (document.getElementById("activeScenarioList")) {
            await loadScenarios();
        }

        // Refresh dashboard statistics if available
        if (document.getElementById("totalUsers")) {
            loadDashboardStats();
        }

    } catch (error) {
        statusMessage.textContent = error.message;
        statusMessage.style.color = "#ff6b6b";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Create Scenario";
    }
}


// ========================================
// LOAD ACTIVE AND INACTIVE SCENARIOS
// ========================================

async function loadScenarios() {
    const activeList = document.getElementById("activeScenarioList");
    const inactiveList = document.getElementById("inactiveScenarioList");

    try {
        const response = await fetch("/api/admin/scenarios");

        if (!response.ok) {
            throw new Error("Unable to load scenarios.");
        }

        const scenarios = await response.json();

        const activeScenarios = scenarios.filter(
            scenario => Number(scenario.is_active) === 1
        );

        const inactiveScenarios = scenarios.filter(
            scenario => Number(scenario.is_active) === 0
        );

        function renderScenarios(items, isActive) {

            if (items.length === 0) {
                return "<p>No scenarios available.</p>";
            }

            return items.map(scenario => `
                <div class="scenario-card">

                    <div>
                        <h3>${escapeHTML(scenario.title)}</h3>

                        <p>Sender: ${escapeHTML(scenario.sender)}</p>

                        <p>Difficulty: ${escapeHTML(scenario.difficulty)}</p>

                        <span class="scenario-status">
                            ${isActive ? "Active" : "Inactive"}
                        </span>
                    </div>

                    ${
                        isActive
                        ? `<button
                            class="delete-button"
                            data-id="${scenario.id}">
                            Deactivate
                           </button>`
                        : `<button
                            class="restore-button"
                            data-id="${scenario.id}">
                            Restore
                           </button>`
                    }

                </div>
            `).join("");
        }

        if (activeList) {
            activeList.innerHTML =
                renderScenarios(activeScenarios, true);
        }

        if (inactiveList) {
            inactiveList.innerHTML =
                renderScenarios(inactiveScenarios, false);
        }

    } catch (error) {
        console.error("Scenario loading error:", error);

        if (activeList) {
            activeList.innerHTML = "<p>Could not load scenarios.</p>";
        }

        if (inactiveList) {
            inactiveList.innerHTML = "<p>Could not load scenarios.</p>";
        }
    }
}


// ========================================
// DEACTIVATE AND RESTORE SCENARIOS
// ========================================

async function handleScenarioAction(event) {

    const deleteButton = event.target.closest(".delete-button");
    const restoreButton = event.target.closest(".restore-button");

    if (!deleteButton && !restoreButton) {
        return;
    }

    const button = deleteButton || restoreButton;
    const scenarioId = button.dataset.id;

    const isRestore = Boolean(restoreButton);

    const confirmed = confirm(
        isRestore
            ? "Are you sure you want to restore this scenario?"
            : "Are you sure you want to deactivate this scenario?"
    );

    if (!confirmed) {
        return;
    }

    button.disabled = true;

    try {
        const url = isRestore
            ? `/api/admin/scenarios/${scenarioId}/restore`
            : `/api/admin/scenarios/${scenarioId}`;

        const response = await fetch(url, {
            method: isRestore ? "PATCH" : "DELETE"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Operation failed.");
        }

        alert(data.message);

        // Refresh both scenario lists
        await loadScenarios();

        // Refresh dashboard statistics if available
        if (document.getElementById("totalUsers")) {
            loadDashboardStats();
        }

    } catch (error) {
        console.error("Scenario action error:", error);

        alert(error.message || "Could not complete the operation.");

        button.disabled = false;
    }
}


// ========================================
// HTML ESCAPING
// ========================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// ========================================
// ANALYTICS
// ========================================

async function loadAnalytics() {
    try {
        const response = await fetch("/api/admin/analytics");

        if (!response.ok) {
            throw new Error("Unable to load analytics.");
        }

        const data = await response.json();

        // Calculate awareness indicators
        const total = data.totalAttempts;

        const safeResponses =
            data.reportedAttempts + data.ignoredAttempts;

        const riskyResponses = data.clickedAttempts;

        const safePercentage = total > 0
            ? Math.round((safeResponses / total) * 100)
            : 0;

        const riskyPercentage = total > 0
            ? Math.round((riskyResponses / total) * 100)
            : 0;

        // Update awareness percentages
        document.getElementById("safeRate").textContent =
            safePercentage + "%";

        document.getElementById("riskyRate").textContent =
            riskyPercentage + "%";

        // Update progress bars
        document.getElementById("safeBar").style.width =
            safePercentage + "%";

        document.getElementById("riskyBar").style.width =
            riskyPercentage + "%";

        // Update statistics
        document.getElementById("analyticsAttempts").textContent =
            data.totalAttempts;

        document.getElementById("analyticsReported").textContent =
            data.reportedAttempts;

        document.getElementById("analyticsClicked").textContent =
            data.clickedAttempts;

        // Doughnut chart
        const chartCanvas = document.getElementById("actionChart");

        if (chartCanvas && window.Chart) {

            if (actionChart) {
                actionChart.destroy();
            }

            actionChart = new Chart(chartCanvas, {
                type: "doughnut",

                data: {
                    labels: ["Clicked", "Ignored", "Reported"],

                    datasets: [{
                        data: [
                            data.clickedAttempts,
                            data.ignoredAttempts,
                            data.reportedAttempts
                        ],

                        backgroundColor: [
                            "#ef6464",
                            "#64748b",
                            "#36d9ed"
                        ],

                        borderWidth: 0
                    }]
                },

                options: {
                    responsive: true,

                    plugins: {
                        legend: {
                            position: "bottom",
                            labels: {
                                color: "#cbd5e1",
                                padding: 20
                            }
                        }
                    }
                }
            });
        }

    } catch (error) {
        console.error("Analytics loading error:", error);
    }
}


// ========================================
// SCENARIO PERFORMANCE BAR CHART
// ========================================


async function loadScenarioPerformance() {
    try {
        const response = await fetch("/api/admin/scenario-performance");

        if (!response.ok) {
            throw new Error("Unable to load scenario performance.");
        }

        const data = await response.json();

        const canvas = document.getElementById("scenarioPerformanceChart");

        if (!canvas || !window.Chart) {
            return;
        }

        if (scenarioPerformanceChart) {
            scenarioPerformanceChart.destroy();
        }

        scenarioPerformanceChart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: data.map(item => item.title),

                datasets: [
                    {
                        label: "Clicked",
                        data: data.map(item => item.clicked),
                        backgroundColor: "#ef6464",
                        borderRadius: 4,
                        barPercentage: 0.85,
                        categoryPercentage: 0.85
                    },
                    {
                        label: "Ignored",
                        data: data.map(item => item.ignored),
                        backgroundColor: "#64748b",
                        borderRadius: 4,
                        barPercentage: 0.85,
                        categoryPercentage: 0.85
                    },
                    {
                        label: "Reported",
                        data: data.map(item => item.reported),
                        backgroundColor: "#36d9ed",
                        borderRadius: 4,
                        barPercentage: 0.85,
                        categoryPercentage: 0.85
                    }
                ]
            },

            options: {
                indexAxis: "y",

                responsive: true,

                maintainAspectRatio: false,

                scales: {
                    x: {
                        stacked: true,
                        beginAtZero: true,

                        ticks: {
                            color: "#cbd5e1",
                            precision: 0
                        },

                        grid: {
                            color: "rgba(148, 163, 184, 0.08)"
                        },

                        title: {
                            display: true,
                            text: "Number of User Actions",
                            color: "#94a3b8"
                        }
                    },

                    y: {
                        stacked: true,

                        ticks: {
                            color: "#cbd5e1",
                            autoSkip: false,
                            font: {
                                size: 11
                            }
                        },

                        grid: {
                            display: false
                        }
                    }
                },

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            color: "#cbd5e1",
                            padding: 20,
                            usePointStyle: true,
                            pointStyle: "rectRounded"
                        }
                    },

                    tooltip: {
                        backgroundColor: "#1e293b",
                        titleColor: "#ffffff",
                        bodyColor: "#cbd5e1",
                        padding: 12
                    }
                }
            }
        });

    } catch (error) {
        console.error("Performance chart error:", error);
    }
}
