
const API_BASE = "http://localhost:5454";

const loading = document.getElementById("loading");
const content = document.getElementById("restaurantContent");
const message = document.getElementById("message");
const statusButton = document.getElementById("statusButton");
const refreshButton = document.getElementById("refreshButton");

let restaurantData = null;

function showMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#dc2626" : "#15803d";
}

async function apiRequest(url, options = {}) {
    const token = sessionStorage.getItem("token");

    if (!token) {
        throw new Error("Login session expired. Please login again.");
    }

    const response = await fetch(API_BASE + url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token,
            ...(options.headers || {})
        }
    });

    const text = await response.text();

    let data = null;

    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = text;
    }

    if (!response.ok) {
        throw new Error(
            data?.message || data?.error || `Request failed: ${response.status}`
        );
    }

    return data;
}

function displayRestaurant(restaurant) {
    if (!restaurant || !restaurant.id) {
        throw new Error("Restaurant details were not returned by the server.");
    }

    restaurantData = restaurant;

    document.getElementById("restaurantName").textContent =
        restaurant.name || "My Restaurant";

    document.getElementById("restaurantCuisine").textContent =
        restaurant.cuisineType || "Cuisine not specified";

    document.getElementById("restaurantId").textContent =
        restaurant.id;

    document.getElementById("nameValue").textContent =
        restaurant.name || "-";

    document.getElementById("cuisineValue").textContent =
        restaurant.cuisineType || "-";

    document.getElementById("addressValue").textContent =
        typeof restaurant.address === "string"
            ? restaurant.address
            : restaurant.address?.streetAddress || "-";

    document.getElementById("descriptionValue").textContent =
        restaurant.description || "-";

    document.getElementById("hoursValue").textContent =
        restaurant.openingHours || "-";

    updateStatusUI(Boolean(restaurant.open));

    loading.hidden = true;
    content.hidden = false;
}

function updateStatusUI(isOpen) {
    const status = document.getElementById("restaurantStatus");

    status.textContent = isOpen ? "OPEN" : "CLOSED";
    status.className = "status " + (isOpen ? "open" : "closed");

    statusButton.textContent = isOpen
        ? "Close Restaurant"
        : "Open Restaurant";
}

async function loadRestaurant() {
    loading.hidden = false;
    content.hidden = true;
    message.textContent = "";

    try {
        const restaurant = await apiRequest("/api/owner/restaurant");
        displayRestaurant(restaurant);
    } catch (error) {
        loading.hidden = true;
        showMessage(error.message, true);
    }
}

async function toggleRestaurantStatus() {
    if (!restaurantData) return;

    statusButton.disabled = true;
    showMessage("Updating restaurant status...");

    try {
        const updatedRestaurant = await apiRequest(
            "/api/owner/restaurant/status",
            { method: "PUT" }
        );

        displayRestaurant(updatedRestaurant);
        showMessage("Restaurant status updated successfully.");
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        statusButton.disabled = false;
    }
}

statusButton.addEventListener("click", toggleRestaurantStatus);
refreshButton.addEventListener("click", loadRestaurant);

document.addEventListener("DOMContentLoaded", loadRestaurant);
