
const registerForm = document.getElementById("registerForm");
const formMessage = document.getElementById("formMessage");

registerForm.addEventListener("submit", async (event) => {
    // Prevent the browser from refreshing the page
    event.preventDefault();

    // Collect values from the form
    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const submitButton = registerForm.querySelector("button");

    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    try {
        // Send registration data to the backend
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed.");
        }

        formMessage.textContent = data.message;
        formMessage.style.color = "#36d9ed";

        registerForm.reset();

        // Redirect to login after successful registration
        setTimeout(() => {
            window.location.href = "login.html";
        }, 1500);

    } catch (error) {
        formMessage.textContent = error.message;
        formMessage.style.color = "#ff6b6b";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Create Account";
    }
});
