
// ============================================
// FOODIEHUB - CUSTOMER HOME PAGE
// ============================================

// HTML Elements
const restaurantList = document.getElementById("restaurantList");
const restaurantMessage = document.getElementById("restaurantMessage");
const restaurantCount = document.getElementById("restaurantCount");

let allRestaurants = [];

// Default restaurant image
const DEFAULT_RESTAURANT_IMAGE =
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700";


// ============================================
// GET RESTAURANT IMAGE
// ============================================

function getRestaurantImage(restaurant) {

    if (restaurant.image) {
        return restaurant.image;
    }

    if (restaurant.imageUrl) {
        return restaurant.imageUrl;
    }

    if (Array.isArray(restaurant.images) && restaurant.images.length > 0) {
        return restaurant.images[0];
    }

    return DEFAULT_RESTAURANT_IMAGE;
}


// ============================================
// SHOW MESSAGE
// ============================================

function showRestaurantMessage(message, isError = false) {

    if (!restaurantMessage) return;

    restaurantMessage.textContent = message;

    restaurantMessage.style.color = isError
        ? "#dc3545"
        : "#198754";
}


// ============================================
// RENDER RESTAURANTS
// ============================================

function renderRestaurants(restaurants) {

    if (!restaurantList) return;

    restaurantList.innerHTML = "";

    if (!Array.isArray(restaurants) || restaurants.length === 0) {

        restaurantList.innerHTML = `
            <div class="empty-state">
                <h3>No restaurants found</h3>
                <p>Please check again later.</p>
            </div>
        `;

        if (restaurantCount) {
            restaurantCount.textContent = "0 restaurants available";
        }

        return;
    }

    if (restaurantCount) {
        restaurantCount.textContent =
            `${restaurants.length} restaurants available`;
    }

    restaurants.forEach(restaurant => {

        const card = document.createElement("article");

        card.className = "restaurant-card";

        const name = restaurant.name || "Restaurant";

        const image = getRestaurantImage(restaurant);

        const rating = restaurant.rating ?? "New";

        const cuisine =
            restaurant.cuisineType ||
            restaurant.cuisine ||
            restaurant.description ||
            "Multiple cuisines";

        const isClosed =
            restaurant.open === false ||
            restaurant.isOpen === false;

        const status = isClosed ? "Closed" : "Available";

        // Restaurant image
        const restaurantImage = document.createElement("img");

        restaurantImage.src = image;
        restaurantImage.alt = name;
        restaurantImage.loading = "lazy";

        restaurantImage.onerror = function () {
            this.onerror = null;
            this.src = DEFAULT_RESTAURANT_IMAGE;
        };

        // Restaurant information
        const info = document.createElement("div");

        info.className = "restaurant-info";

        const title = document.createElement("h3");
        title.textContent = name;

        const description = document.createElement("p");
        description.textContent = cuisine;

        const meta = document.createElement("div");
        meta.className = "restaurant-meta";

        const ratingElement = document.createElement("span");
        ratingElement.className = "restaurant-rating";
        ratingElement.textContent = `⭐ ${rating}`;

        const statusElement = document.createElement("span");

        statusElement.textContent = status;

        statusElement.className = isClosed
            ? "restaurant-closed"
            : "restaurant-open";

        meta.appendChild(ratingElement);
        meta.appendChild(statusElement);

        info.appendChild(title);
        info.appendChild(description);
        info.appendChild(meta);

        card.appendChild(restaurantImage);
        card.appendChild(info);

        // Open menu when restaurant ID is available
        if (restaurant.id != null) {

            card.style.cursor = "pointer";
            card.setAttribute("role", "link");
            card.setAttribute("tabindex", "0");

            const openMenu = () => {
                window.location.href =
                    `menu.html?restaurantId=${encodeURIComponent(restaurant.id)}`;
            };

            card.addEventListener("click", openMenu);

            card.addEventListener("keydown", function (event) {

                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openMenu();
                }

            });
        }

        restaurantList.appendChild(card);

    });

}


// ============================================
// LOAD RESTAURANTS FROM BACKEND
// ============================================

async function loadRestaurants() {

    if (!restaurantList) {
        console.error("Restaurant list element not found.");
        return;
    }

    restaurantList.innerHTML = `
        <div class="loading-card">
            Loading restaurants...
        </div>
    `;

    showRestaurantMessage("");

    try {

        // Backend API: GET /api/restaurants
        const result = await ApiService.get(API.restaurants);

        allRestaurants = Array.isArray(result)
            ? result
            : (
                result?.content ||
                result?.restaurants ||
                []
            );

        renderRestaurants(allRestaurants);

        showRestaurantMessage(
            "Restaurants loaded successfully."
        );

    } catch (error) {

        console.error("Restaurant API error:", error);

        restaurantList.innerHTML = `
            <div class="error-state">
                <h3>Unable to load restaurants</h3>
                <p>${error.message || "Please try again later."}</p>
                <button type="button" id="retryRestaurantButton">
                    Try Again
                </button>
            </div>
        `;

        if (restaurantCount) {
            restaurantCount.textContent = "";
        }

        showRestaurantMessage(
            "Could not connect to the restaurant service.",
            true
        );

        const retryButton =
            document.getElementById("retryRestaurantButton");

        if (retryButton) {
            retryButton.addEventListener("click", loadRestaurants);
        }

    }

}


// ============================================
// HOME PAGE SEARCH
// ============================================

// Search button and Enter handling are already
// implemented in customer/home.html.
// The restaurants page will handle the search.


 // ============================================
 // INITIALIZE HOME PAGE
 // ============================================

document.addEventListener("DOMContentLoaded", function () {
    loadRestaurants();
});
