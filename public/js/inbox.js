
const messageList = document.getElementById("messageList");
const previewSection = document.getElementById("previewSection");
const messageCount = document.getElementById("messageCount");

let scenarios = [];
let userAttempts = new Map();

const actionMessages = {
    click: {
        title: "You chose to interact with the message.",
        explanation: "Clicking an unexpected link can expose you to malicious websites or credential theft."
    },
    ignore: {
        title: "You chose to ignore the message.",
        explanation: "Ignoring a suspicious message avoids interacting with potentially harmful content. Reporting it can also help security teams investigate."
    },
    report: {
        title: "You reported the message.",
        explanation: "Reporting suspicious messages helps security teams investigate potential threats."
    }
};

async function loadScenarios() {
    try {
        const [scenarioResponse, attemptsResponse] = await Promise.all([
            fetch("/api/scenarios"),
            fetch("/api/my-attempts")
        ]);

        if (!scenarioResponse.ok || !attemptsResponse.ok) {
            throw new Error("Unable to load inbox data. Please log in again.");
        }

        scenarios = await scenarioResponse.json();

        const attempts = await attemptsResponse.json();

        userAttempts = new Map(
            attempts.map(attempt => [
                Number(attempt.scenario_id),
                attempt
            ])
        );

        messageCount.textContent = scenarios.length;

        if (scenarios.length === 0) {
            messageList.innerHTML =
                "<p class='loading'>No messages available.</p>";
            return;
        }

        messageList.innerHTML = scenarios.map(scenario => {
            const answered = userAttempts.has(Number(scenario.id));

            return `
                <article class="message-card"
                    data-id="${scenario.id}"
                    tabindex="0"
                    role="button"
                    aria-label="Open ${escapeHTML(scenario.subject)}">

                    <h3>${escapeHTML(scenario.subject)}</h3>

                    <p class="sender">
                        ${escapeHTML(scenario.sender)}
                    </p>

                    <p>
                        ${escapeHTML(scenario.message.slice(0, 85))}...
                    </p>

                    <span class="difficulty">
                        ${escapeHTML(scenario.difficulty)}
                    </span>

                    ${answered
                        ? `<span class="answered-label">Responded</span>`
                        : ""}
                </article>
            `;
        }).join("");

    } catch (error) {
        messageList.innerHTML =
            `<p class="error">${escapeHTML(error.message)}</p>`;

        console.error(error);
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function openMessage(id) {
    const scenario = scenarios.find(item => Number(item.id) === id);

    if (!scenario) return;

    document.querySelectorAll(".message-card").forEach(card => {
        card.classList.toggle(
            "selected",
            Number(card.dataset.id) === id
        );
    });

    const previousAttempt = userAttempts.get(id);

    previewSection.innerHTML = `
        <div class="preview-header">
            <h2>${escapeHTML(scenario.subject)}</h2>
            <p><strong>From:</strong> ${escapeHTML(scenario.sender)}</p>
            <p><strong>Difficulty:</strong> ${escapeHTML(scenario.difficulty)}</p>
        </div>

        <div class="preview-body">
            ${escapeHTML(scenario.message)}
        </div>

        <h3 class="action-title">What would you do?</h3>

        <div class="action-buttons">
            <button data-action="click">I would click</button>
            <button data-action="ignore">Ignore</button>
            <button data-action="report">Report</button>
        </div>

        <div id="feedback"></div>
    `;

    const actionButtons = previewSection.querySelectorAll("[data-action]");

    if (previousAttempt) {
        actionButtons.forEach(button => {
            button.disabled = true;
        });

        showFeedback(scenario, previousAttempt.action, true);
        return;
    }

    actionButtons.forEach(button => {
        button.addEventListener("click", () => {
            handleAction(button.dataset.action, scenario);
        });
    });
}

function showFeedback(scenario, action, alreadyAnswered = false) {
    const feedback = document.getElementById("feedback");
    const result = actionMessages[action];

    if (!feedback || !result) return;

    feedback.innerHTML = `
        <div class="feedback">
            <strong>${result.title}</strong>
            <p>${result.explanation}</p>

            <br>

            <strong>What to notice:</strong>
            <p>${escapeHTML(scenario.explanation)}</p>

            <p class="success-message">
                ${alreadyAnswered
                    ? "You have already responded to this message. Your previous response is saved."
                    : "Your response has been recorded successfully."}
            </p>
        </div>
    `;
}

async function handleAction(action, scenario) {
    const feedback = document.getElementById("feedback");
    const actionButtons = previewSection.querySelectorAll("[data-action]");

    // Prevent multiple clicks while the request is processing
    actionButtons.forEach(button => {
        button.disabled = true;
    });

    feedback.innerHTML = "<p>Recording your response...</p>";

    try {
        const response = await fetch("/api/attempts", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                scenarioId: Number(scenario.id),
                action
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not record your response.");
        }

        userAttempts.set(Number(scenario.id), {
            scenario_id: Number(scenario.id),
            action
        });

        const card = messageList.querySelector(
            `[data-id="${scenario.id}"]`
        );

        if (card && !card.querySelector(".answered-label")) {
            card.insertAdjacentHTML(
                "beforeend",
                `<span class="answered-label">Responded</span>`
            );
        }

        showFeedback(scenario, action);

    } catch (error) {
        console.error("Action recording error:", error);

        feedback.innerHTML = `
            <div class="feedback">
                <strong>Unable to record your response.</strong>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

        // If the server says this was already answered,
        // refresh the saved attempts rather than allowing another try.
        if (error.message.includes("already responded")) {
            await loadScenarios();
        } else {
            actionButtons.forEach(button => {
                button.disabled = false;
            });
        }
    }
}

messageList.addEventListener("click", event => {
    const card = event.target.closest(".message-card");

    if (card) {
        openMessage(Number(card.dataset.id));
    }
});

messageList.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
        const card = event.target.closest(".message-card");

        if (card) {
            event.preventDefault();
            openMessage(Number(card.dataset.id));
        }
    }
});

loadScenarios();
