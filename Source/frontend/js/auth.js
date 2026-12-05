
function showAuthMessage(message, success = false) {
    const element = document.getElementById("auth-message");

    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "#198754" : "#dc3545";
}

function redirectByRole(role) {

    switch (role) {

        case "ROLE_CUSTOMER":
            window.location.href = "customer/home.html";
            break;

        case "ROLE_ADMIN":
            window.location.href = "admin/dashboard.html";
            break;

        case "ROLE_RESTAURANT_OWNER":
            window.location.href = "owner/dashboard.html";
            break;

        case "ROLE_DELIVERY_PARTNER":
            window.location.href = "delivery/dashboard.html";
            break;

        default:
            showAuthMessage("Unknown user role. Contact administrator.");
    }
}

// LOGIN

const loginForm = document.getElementById("login-form");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const button = document.getElementById("login-btn");

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        button.disabled = true;
        button.textContent = "Logging in...";

        try {

            const response = await ApiService.post(
                "/auth/signin",
                { email, password }
            );

            if (!response.jwt || !response.role) {
                throw new Error("Invalid login response from server.");
            }

            ApiService.setToken(response.jwt);

            sessionStorage.setItem("role", response.role);

            showAuthMessage("Login successful!", true);

            redirectByRole(response.role);

        } catch(error) {

            showAuthMessage(error.message || "Login failed.");

        } finally {

            button.disabled = false;
            button.textContent = "Login →";
        }
    });
}

// SIGNUP

const signupForm = document.getElementById("signup-form");

if (signupForm) {

    signupForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const button = document.getElementById("signup-btn");

        const fullName = document.getElementById("fullName").value.trim();

        const email = document.getElementById("signup-email").value.trim();

        const password = document.getElementById("signup-password").value;

        const confirmPassword = document.getElementById("confirm-password").value;

        if (password.length < 8) {
            showAuthMessage("Password must contain at least 8 characters.");
            return;
        }

        if (password !== confirmPassword) {
            showAuthMessage("Passwords do not match.");
            return;
        }

        button.disabled = true;
        button.textContent = "Creating account...";

        try {

            const response = await ApiService.post(
                "/auth/signup",
                {
                    fullName,
                    email,
                    password
                }
            );

            if (!response.jwt || !response.role) {
                throw new Error("Invalid signup response.");
            }

            ApiService.setToken(response.jwt);

            sessionStorage.setItem("role", response.role);

            showAuthMessage("Account created successfully!", true);

            redirectByRole(response.role);

        } catch(error) {

            showAuthMessage(error.message || "Signup failed.");

        } finally {

            button.disabled = false;
            button.textContent = "Create Account →";
        }
    });
}
