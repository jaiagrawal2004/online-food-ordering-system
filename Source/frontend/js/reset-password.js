
"use strict";

/* ==========================================
   FOODIEHUB - RESET PASSWORD
   API: POST /auth/reset-password
========================================== */

const params = new URLSearchParams(window.location.search);
const token = params.get("token");

const form = document.getElementById("reset-form");
const passwordInput = document.getElementById("password");
const confirmInput = document.getElementById("confirmPassword");

const message = document.getElementById("reset-message");
const button = document.getElementById("reset-btn");

const strengthFill = document.getElementById("strength-fill");
const strengthText = document.getElementById("strength-text");


/* SHOW MESSAGE */

function showMessage(text, type) {
    message.textContent = text;
    message.className = type;
}


/* SHOW / HIDE PASSWORD */

document.querySelectorAll(".toggle-password").forEach(toggle => {

    toggle.addEventListener("click", function() {

        const input = document.getElementById(this.dataset.target);

        if (input.type === "password") {
            input.type = "text";
            this.textContent = "HIDE";
        } else {
            input.type = "password";
            this.textContent = "SHOW";
        }

    });

});


/* PASSWORD STRENGTH */

passwordInput.addEventListener("input", function() {

    const password = this.value;
    let score = 0;

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    const levels = [
        {
            width: "0%",
            text: "Password strength",
            color: "#e9e9e9"
        },
        {
            width: "25%",
            text: "Weak password",
            color: "#e74c3c"
        },
        {
            width: "50%",
            text: "Fair password",
            color: "#f39c12"
        },
        {
            width: "75%",
            text: "Good password",
            color: "#3498db"
        },
        {
            width: "100%",
            text: "Strong password",
            color: "#27ae60"
        }
    ];

    const level = password.length === 0
        ? levels[0]
        : levels[score];

    strengthFill.style.width = level.width;
    strengthFill.style.background = level.color;
    strengthText.textContent = level.text;

});


/* CHECK RESET TOKEN */

if (!token) {

    showMessage(
        "Reset token is missing. Please request a new password reset link.",
        "error"
    );

    button.disabled = true;

}


/* RESET PASSWORD API */

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    if (!token) return;

    if (password.length < 8) {

        showMessage(
            "Password must be at least 8 characters.",
            "error"
        );

        return;
    }

    if (password !== confirmPassword) {

        showMessage(
            "Passwords do not match. Please try again.",
            "error"
        );

        return;
    }

    button.disabled = true;
    button.textContent = "Updating Password...";

    message.className = "";

    try {

        const result = await ApiService.post(
            "/auth/reset-password",
            {
                token: token,
                password: password
            }
        );

        showMessage(
            result?.message ||
            "Password reset successful! You can now login.",
            "success"
        );

        form.reset();

        strengthFill.style.width = "0%";
        strengthText.textContent = "Password strength";

        button.textContent = "Password Updated";

    } catch (error) {

        showMessage(
            error.message || "Unable to reset password. Please try again.",
            "error"
        );

        button.disabled = false;
        button.textContent = "Reset Password →";

    }

});
