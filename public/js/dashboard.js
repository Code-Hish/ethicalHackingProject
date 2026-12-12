
document.addEventListener("DOMContentLoaded", () => {

    loadUserDashboard();

    const logoutBtn = document.getElementById("logoutBtn");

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
            console.error(error);
            alert("Could not log out. Please try again.");
        }
    });

});


async function loadUserDashboard() {

    try {
        const response = await fetch("/api/user/dashboard");

        if (!response.ok) {
            throw new Error("Unable to load dashboard.");
        }

        const data = await response.json();

        document.getElementById("userName").textContent =
            data.user.name;

        document.getElementById("totalAttempts").textContent =
            data.stats.totalAttempts;

        document.getElementById("safeDecisions").textContent =
            data.stats.safeDecisions;

        document.getElementById("riskyDecisions").textContent =
            data.stats.riskyDecisions;

    } catch (error) {
        console.error("Dashboard error:", error);
    }

}
