
/* ==========================================
   FOODIEHUB - OWNER PROFILE
   Backend: Spring Boot
   API: GET /api/users/profile
========================================== */

document.addEventListener("DOMContentLoaded", () => {
    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (role && role !== "ROLE_RESTAURANT_OWNER") {
        alert("Access denied. Restaurant owner account required.");
        window.location.href = "../login.html";
        return;
    }

    loadOwnerProfile();

    document.getElementById("refreshBtn")
        ?.addEventListener("click", loadOwnerProfile);

    document.getElementById("logoutBtn")
        ?.addEventListener("click", logout);
});

async function loadOwnerProfile() {
    const refreshBtn = document.getElementById("refreshBtn");

    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.textContent = "Loading...";
    }

    try {
        const user = await ApiService.get("/api/users/profile");

        displayOwnerProfile(user);

    } catch (error) {
        console.error("Owner profile error:", error);
        showMessage(error.message || "Unable to load profile.", "error");

    } finally {
        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.textContent = "↻ Refresh";
        }
    }
}

function displayOwnerProfile(user) {
    if (!user) return;

    setText("profileName", user.fullName);
    setText("profileEmail", user.email);
    setText("profileRole", formatRole(user.role));
    setText("profileStatus", user.status || "ACTIVE");
    setText("profileId", user.id);

    const initial = (user.fullName || "O").trim().charAt(0).toUpperCase();

    setText("profileAvatar", initial);
    setText("profileInitial", initial);

    displayAddresses(user.addresses || []);
}

function displayAddresses(addresses) {
    const container = document.getElementById("addressContainer");

    if (!container) return;

    container.replaceChildren();

    if (!Array.isArray(addresses) || addresses.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-address";
        empty.textContent = "No saved addresses found.";
        container.appendChild(empty);
        return;
    }

    addresses.forEach((address, index) => {
        const card = document.createElement("div");
        card.className = "address-card";

        const heading = document.createElement("h4");
        heading.textContent = address.fullName || `Address ${index + 1}`;

        const street = document.createElement("p");
        street.textContent = address.streetAddress || "";

        const location = document.createElement("p");
        location.textContent = [
            address.city,
            address.state,
            address.postalCode,
            address.country
        ].filter(Boolean).join(", ");

        card.append(heading, street, location);
        container.appendChild(card);
    });
}

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent =
            value !== null && value !== undefined && value !== ""
                ? value
                : "Not available";
    }
}

function formatRole(role) {
    if (!role) return "Not available";

    return role
        .replace("ROLE_", "")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function showMessage(message, type) {
    const box = document.getElementById("profileMessage");

    if (!box) {
        alert(message);
        return;
    }

    box.textContent = message;
    box.className = "profile-message " + type;
}

function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");

    window.location.href = "../login.html";
}
