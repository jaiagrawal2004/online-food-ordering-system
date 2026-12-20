
/* ==========================================
   FOODIEHUB - OWNER PROFILE
   Backend: Spring Boot
   API: GET /api/users/profile
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    // CHECK LOGIN
    if (!token) {
        alert("Please login first.");
        window.location.href = "../login.html";
        return;
    }

    // CHECK OWNER ROLE
    if (role && role !== "ROLE_RESTAURANT_OWNER") {
        alert("Access denied. Restaurant owner account required.");
        window.location.href = "../login.html";
        return;
    }

    // LOAD PROFILE
    loadOwnerProfile();

    // REFRESH BUTTON
    document.getElementById("refreshBtn")
        ?.addEventListener("click", loadOwnerProfile);

    // LOGOUT BUTTONS
    document.getElementById("logoutBtn")
        ?.addEventListener("click", logout);

    document.getElementById("logoutBtnBottom")
        ?.addEventListener("click", logout);

});


// ==========================================
// LOAD OWNER PROFILE
// ==========================================

async function loadOwnerProfile() {

    const refreshBtn = document.getElementById("refreshBtn");

    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.textContent = "Loading...";
    }

    try {

        showMessage("Loading profile...", "success");

        const user = await ApiService.get("/api/users/profile");

        displayOwnerProfile(user);

        showMessage("Profile loaded successfully.", "success");

    } catch (error) {

        console.error("Owner profile error:", error);

        showMessage(
            error.message || "Unable to load owner profile.",
            "error"
        );

    } finally {

        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.textContent = "↻ Refresh";
        }

    }
}


// ==========================================
// DISPLAY OWNER PROFILE
// ==========================================

function displayOwnerProfile(user) {

    if (!user) {
        showMessage("Profile data not found.", "error");
        return;
    }

    const name = user.fullName || "Owner";
    const email = user.email || "Not available";
    const role = formatRole(user.role);
    const status = user.status || "ACTIVE";

    setText("profileName", name);
    setText("profileEmail", email);

    setText("fullName", name);
    setText("emailAddress", email);
    setText("accountRole", role);
    setText("statusText", status);
    setText("userId", user.id);

    setText("accountStatus", status.toUpperCase());

    // AVATAR INITIAL
    const initial = name.trim().charAt(0).toUpperCase();

    setText("profileAvatar", initial);
    setText("ownerAvatar", initial);

}


// ==========================================
// SET TEXT SAFELY
// ==========================================

function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent =
            value !== null && value !== undefined && value !== ""
                ? value
                : "Not available";
    }

}


// ==========================================
// FORMAT ROLE
// ==========================================

function formatRole(role) {

    if (!role) return "Not available";

    return String(role)
        .replace("ROLE_", "")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, letter => letter.toUpperCase());

}


// ==========================================
// SHOW MESSAGE
// ==========================================

function showMessage(message, type = "success") {

    const box = document.getElementById("alertMessage");

    if (!box) {
        console.log(message);
        return;
    }

    box.textContent = message;
    box.className = "alert-message " + type;
    box.style.display = "block";

    if (type === "success" && message !== "Loading profile...") {

        setTimeout(() => {
            box.style.display = "none";
        }, 3000);

    }

}


// ==========================================
// LOGOUT
// ==========================================

function logout() {

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");

    window.location.href = "../login.html";

}
