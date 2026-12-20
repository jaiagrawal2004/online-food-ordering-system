
/* ==========================================
   FOODIEHUB - OWNER RESTAURANT
   Backend: Spring Boot
   Base URL: http://localhost:8080
========================================== */

const OWNER_RESTAURANT_API = "/api/owner/restaurant";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

let restaurantData = null;
let statusRequestRunning = false;

document.addEventListener("DOMContentLoaded", () => {
    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (role && role !== "ROLE_RESTAURANT_OWNER") {
        alert("Access denied. Restaurant owner account required.");
        window.location.href = "../login.html";
        return;
    }

    setupEvents();
    loadMyRestaurant();
});

function setupEvents() {
    document.getElementById("refreshBtn")
        .addEventListener("click", loadMyRestaurant);

    document.getElementById("statusToggle")
        .addEventListener("click", toggleRestaurantStatus);

    document.getElementById("statusActionBtn")
        .addEventListener("click", toggleRestaurantStatus);

    document.getElementById("logoutBtn")
        .addEventListener("click", logout);
}

async function loadMyRestaurant() {
    const refreshBtn = document.getElementById("refreshBtn");

    refreshBtn.disabled = true;
    refreshBtn.textContent = "Loading...";

    hideAlert();

    try {
        const restaurant = await ApiService.get(OWNER_RESTAURANT_API);

        if (!restaurant || !restaurant.id) {
            throw new Error("Restaurant information was not returned by the server.");
        }

        restaurantData = restaurant;
        renderRestaurant(restaurant);

    } catch (error) {
        console.error("Restaurant loading error:", error);

        showAlert(
            error.message || "Unable to load restaurant information.",
            "error"
        );

        document.getElementById("bannerRestaurantName").textContent =
            "Restaurant unavailable";

    } finally {
        refreshBtn.disabled = false;
        refreshBtn.textContent = "↻ Refresh";
    }
}

function renderRestaurant(restaurant) {
    const contact = restaurant.contactInformation || {};
    const address = restaurant.address || {};

    const restaurantName = restaurant.name || "My Restaurant";
    const cuisine = restaurant.cuisineType || "Cuisine not specified";

    document.getElementById("bannerRestaurantName").textContent =
        restaurantName;

    document.getElementById("bannerCuisine").textContent =
        cuisine + (restaurant.description ? " • " + restaurant.description : "");

    document.getElementById("restaurantName").textContent =
        restaurantName;

    document.getElementById("cuisineType").textContent =
        cuisine;

    document.getElementById("restaurantDescription").textContent =
        restaurant.description || "No description added.";

    document.getElementById("openingHours").textContent =
        restaurant.openingHours || "Not specified";

    document.getElementById("registrationDate").textContent =
        formatDate(restaurant.registrationDate);

    document.getElementById("contactEmail").textContent =
        contact.email || "Not available";

    document.getElementById("contactMobile").textContent =
        contact.mobile || "Not available";

    document.getElementById("contactTwitter").textContent =
        contact.twitter || "Not available";

    document.getElementById("contactInstagram").textContent =
        contact.instagram || "Not available";

    document.getElementById("addressName").textContent =
        address.fullName || "Registered Address";

    const addressParts = [
        address.streetAddress,
        address.city,
        address.state,
        address.country
    ].filter(Boolean);

    document.getElementById("restaurantAddress").textContent =
        addressParts.length ? addressParts.join(", ") : "Address not available";

    document.getElementById("addressPostal").textContent =
        address.postalCode ? "PIN: " + address.postalCode : "PIN not available";

    const ratingCount = Number(restaurant.numRating || 0);

    document.getElementById("ratingCount").textContent =
        ratingCount;

    // Restaurant model has numRating (number of ratings),
    // not an average rating field.
    document.getElementById("restaurantRating").textContent =
        ratingCount > 0 ? "—" : "N/A";

    renderRestaurantImage(restaurant.images);

    renderStatus(Boolean(restaurant.open));

    const ownerName = restaurant.owner?.fullName || "Owner";

    document.getElementById("ownerAvatar").textContent =
        ownerName.trim().charAt(0).toUpperCase();
}

function renderRestaurantImage(images) {
    const imageContainer = document.getElementById("restaurantImage");

    imageContainer.replaceChildren();

    if (Array.isArray(images) && images.length > 0 && images[0]) {
        const image = document.createElement("img");

        image.src = images[0];
        image.alt = "Restaurant image";

        image.onerror = () => {
            imageContainer.replaceChildren();

            const placeholder = document.createElement("div");
            placeholder.className = "image-placeholder";
            placeholder.textContent = "🍴";

            imageContainer.appendChild(placeholder);
        };

        imageContainer.appendChild(image);
    } else {
        const placeholder = document.createElement("div");
        placeholder.className = "image-placeholder";
        placeholder.textContent = "🍴";

        imageContainer.appendChild(placeholder);
    }
}

function renderStatus(isOpen) {
    const toggle = document.getElementById("statusToggle");
    const dot = document.getElementById("statusDot");

    toggle.classList.toggle("active", isOpen);
    dot.classList.toggle("open", isOpen);
    dot.classList.toggle("closed", !isOpen);

    document.getElementById("restaurantStatus").textContent =
        isOpen ? "OPEN" : "CLOSED";

    document.getElementById("availabilityTitle").textContent =
        isOpen ? "Your restaurant is open" : "Your restaurant is closed";

    document.getElementById("availabilityDescription").textContent =
        isOpen
            ? "Customers can see your restaurant as open."
            : "Your restaurant is currently marked as closed.";

    document.getElementById("statusActionBtn").textContent =
        isOpen ? "Close Restaurant" : "Open Restaurant";

    toggle.setAttribute(
        "aria-pressed",
        String(isOpen)
    );
}

async function toggleRestaurantStatus() {
    if (!restaurantData || statusRequestRunning) {
        return;
    }

    const confirmed = confirm(
        restaurantData.open
            ? "Are you sure you want to close your restaurant?"
            : "Are you sure you want to open your restaurant?"
    );

    if (!confirmed) {
        return;
    }

    statusRequestRunning = true;

    const toggle = document.getElementById("statusToggle");
    const actionButton = document.getElementById("statusActionBtn");

    toggle.disabled = true;
    actionButton.disabled = true;
    actionButton.textContent = "Updating...";

    hideAlert();

    try {
        const updatedRestaurant = await ApiService.put(
            OWNER_RESTAURANT_API + "/status"
        );

        restaurantData = updatedRestaurant;

        renderRestaurant(updatedRestaurant);

        showAlert(
            "Restaurant status updated successfully.",
            "success"
        );

    } catch (error) {
        console.error("Status update error:", error);

        showAlert(
            error.message || "Could not update restaurant status.",
            "error"
        );

    } finally {
        statusRequestRunning = false;
        toggle.disabled = false;
        actionButton.disabled = false;
    }
}

function formatDate(dateValue) {
    if (!dateValue) {
        return "Not available";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function showAlert(message, type) {
    const alertBox = document.getElementById("alertMessage");

    alertBox.textContent = message;
    alertBox.className = "alert-message " + type;
}

function hideAlert() {
    const alertBox = document.getElementById("alertMessage");

    alertBox.textContent = "";
    alertBox.className = "alert-message";
}

function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");
    window.location.href = "../login.html";
}