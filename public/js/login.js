
const loginForm = document.getElementById("loginForm");
const formMessage = document.getElementById("formMessage");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const submitButton = loginForm.querySelector("button");

    submitButton.disabled = true;
    submitButton.textContent = "Logging in...";

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        formMessage.textContent = "Login successful!";
        formMessage.style.color = "#36d9ed";

        // Redirect users according to their role
        setTimeout(() => {

            if (data.user.role === "admin") {
                window.location.href = "admin.html";
            } else {
                window.location.href = "dashboard.html";
            }

        }, 1000);

    } catch (error) {
        formMessage.textContent = error.message;
        formMessage.style.color = "#ff6b6b";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Log In";
    }
});
