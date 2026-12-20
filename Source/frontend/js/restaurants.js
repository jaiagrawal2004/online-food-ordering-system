
const restaurantList = document.getElementById("restaurantList");
const searchInput = document.getElementById("restaurantSearch");
const searchButton = document.getElementById("searchButton");
const restaurantCount = document.getElementById("restaurantCount");
const restaurantMessage = document.getElementById("restaurantMessage");

let allRestaurants = [];
let favoriteRestaurantIds = new Set();

const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700";

// ==========================================
// HELPERS
// ==========================================

function getRestaurantImage(restaurant) {
    if (Array.isArray(restaurant.images) && restaurant.images.length > 0) {
        return restaurant.images[0] || DEFAULT_IMAGE;
    }

    return restaurant.image || restaurant.imageUrl || DEFAULT_IMAGE;
}

function getRestaurantId(restaurant) {
    return restaurant.id ?? restaurant.restaurantId ?? null;
}

function getFavoriteIdsFromProfile(profile) {
    const user = profile?.user || profile?.data || profile;

    if (!Array.isArray(user?.favorites)) {
        return [];
    }

    return user.favorites
        .map(favorite => favorite.id)
        .filter(id => id !== null && id !== undefined)
        .map(String);
}

// ==========================================
// LOAD CUSTOMER FAVORITES
// ==========================================

async function loadCustomerFavorites() {
    favoriteRestaurantIds.clear();

    if (!ApiService.getToken()) {
        return;
    }

    try {
        const profile = await ApiService.get("/api/users/profile");

        const ids = getFavoriteIdsFromProfile(profile);

        favoriteRestaurantIds = new Set(ids);

    } catch (error) {
        console.error("Unable to load customer favorites:", error);
    }
}

// ==========================================
// RENDER RESTAURANTS
// ==========================================

function renderRestaurants(restaurants) {
    if (!restaurantList) return;

    restaurantList.innerHTML = "";

    if (restaurantCount) {
        restaurantCount.textContent =
            `${restaurants.length} restaurant(s) found`;
    }

    if (!Array.isArray(restaurants) || restaurants.length === 0) {
        restaurantList.innerHTML =
            '<div class="empty-state">No restaurants found.</div>';
        return;
    }

    restaurants.forEach(restaurant => {
        const card = document.createElement("article");
        card.className = "restaurant-card";

        const restaurantId = getRestaurantId(restaurant);

        const name = restaurant.name || "Restaurant";
        const description =
            restaurant.description || "Discover delicious food here.";

        const cuisine =
            restaurant.cuisineType || "Multiple cuisines";

        const rating =
            Number(restaurant.numRating) > 0
                ? Number(restaurant.numRating).toFixed(1)
                : "New";

        const isOpen = restaurant.open === true;
        const image = getRestaurantImage(restaurant);

        // Card HTML
        card.innerHTML = `
            <img class="restaurant-image" src="${DEFAULT_IMAGE}" alt="Restaurant">

            <div class="restaurant-info">
                <h3 class="restaurant-name"></h3>
                <p class="restaurant-description"></p>
                <p class="restaurant-cuisine"></p>

                <div class="restaurant-meta">
                    <span class="restaurant-rating"></span>
                    <span class="restaurant-status"></span>
                </div>

                <div class="restaurant-actions">
                    <button class="view-menu-button" type="button">
                        View Menu →
                    </button>

                    <button class="favorite-toggle-button" type="button">
                        ♥ Add Favorite
                    </button>
                </div>
            </div>
        `;

        // Restaurant details
        card.querySelector(".restaurant-name").textContent = name;
        card.querySelector(".restaurant-description").textContent = description;
        card.querySelector(".restaurant-cuisine").textContent = cuisine;
        card.querySelector(".restaurant-rating").textContent = `⭐ ${rating}`;

        // Image
        const imageElement = card.querySelector(".restaurant-image");
        imageElement.src = image;
        imageElement.alt = name;

        imageElement.addEventListener("error", function () {
            this.onerror = null;
            this.src = DEFAULT_IMAGE;
        });

        // Open / Closed
        const statusElement = card.querySelector(".restaurant-status");

        statusElement.textContent = isOpen ? "Open" : "Closed";

        statusElement.classList.add(
            isOpen ? "restaurant-open" : "restaurant-closed"
        );

        // View Menu
        card.querySelector(".view-menu-button")
            .addEventListener("click", function () {

                if (restaurantId === null || restaurantId === undefined) {
                    alert("Restaurant ID not found.");
                    return;
                }

                window.location.href =
                    `menu.html?restaurantId=${encodeURIComponent(restaurantId)}`;
            });

        // Favorite button
        const favoriteButton =
            card.querySelector(".favorite-toggle-button");

        updateFavoriteButton(favoriteButton, restaurantId);

        favoriteButton.addEventListener("click", function () {
            toggleFavorite(restaurantId, favoriteButton);
        });

        restaurantList.appendChild(card);
    });
}

// ==========================================
// UPDATE FAVORITE BUTTON
// ==========================================

function updateFavoriteButton(button, restaurantId) {
    if (!button) return;

    const isFavorite =
        restaurantId !== null &&
        restaurantId !== undefined &&
        favoriteRestaurantIds.has(String(restaurantId));

    button.textContent = isFavorite
        ? "♥ Remove Favorite"
        : "♥ Add Favorite";

    button.classList.toggle("is-favorite", isFavorite);
}

// ==========================================
// ADD / REMOVE FAVORITE
// Backend endpoint toggles add/remove.
// ==========================================

async function toggleFavorite(restaurantId, button) {

    if (!ApiService.getToken()) {
        alert("Please login first to add restaurants to favorites.");
        window.location.href = "../login.html";
        return;
    }

    if (restaurantId === null || restaurantId === undefined) {
        alert("Restaurant ID not found.");
        return;
    }

    const id = String(restaurantId);
    const wasFavorite = favoriteRestaurantIds.has(id);

    button.disabled = true;
    button.textContent = "Please wait...";

    try {
        await ApiService.put(
            `/api/restaurants/${encodeURIComponent(restaurantId)}/add-favorites`,
            null
        );

        if (wasFavorite) {
            favoriteRestaurantIds.delete(id);
            button.textContent = "♥ Add Favorite";
            button.classList.remove("is-favorite");

            if (restaurantMessage) {
                restaurantMessage.textContent =
                    "Restaurant removed from favorites.";
            }

        } else {
            favoriteRestaurantIds.add(id);
            button.textContent = "♥ Remove Favorite";
            button.classList.add("is-favorite");

            if (restaurantMessage) {
                restaurantMessage.textContent =
                    "Restaurant added to favorites successfully!";
            }
        }

    } catch (error) {
        console.error("Favorite API error:", error);

        button.textContent = wasFavorite
            ? "♥ Remove Favorite"
            : "♥ Add Favorite";

        if (restaurantMessage) {
            restaurantMessage.textContent =
                error.message || "Unable to update favorites.";
        }

        alert(error.message || "Unable to update favorites.");

    } finally {
        button.disabled = false;
    }
}

// ==========================================
// LOAD RESTAURANTS
// ==========================================

async function loadRestaurants() {
    if (!restaurantList) {
        console.error("Restaurant list element not found.");
        return;
    }

    restaurantList.innerHTML =
        '<div class="loading-card">Loading restaurants...</div>';

    if (restaurantMessage) {
        restaurantMessage.textContent = "";
    }

    try {
        const result = await ApiService.get(API.restaurants);

        allRestaurants = Array.isArray(result)
            ? result
            : result?.content || result?.restaurants || [];

        // Load favorite IDs before rendering cards
        await loadCustomerFavorites();

        renderRestaurants(allRestaurants);

    } catch (error) {
        console.error("Restaurant API error:", error);

        if (restaurantCount) {
            restaurantCount.textContent = "Unable to load restaurants";
        }

        if (restaurantMessage) {
            restaurantMessage.textContent = error.message;
        }

        restaurantList.innerHTML = "";

        const errorBox = document.createElement("div");
        errorBox.className = "error-state";
        errorBox.textContent =
            error.message || "Unable to load restaurants.";

        restaurantList.appendChild(errorBox);
    }
}

// ==========================================
// SEARCH RESTAURANTS
// ==========================================

function searchRestaurants() {
    if (!searchInput) return;

    const query = searchInput.value.trim().toLowerCase();

    const filtered = allRestaurants.filter(restaurant => {
        const name = (restaurant.name || "").toLowerCase();
        const cuisine = (restaurant.cuisineType || "").toLowerCase();
        const description = (restaurant.description || "").toLowerCase();

        return (
            name.includes(query) ||
            cuisine.includes(query) ||
            description.includes(query)
        );
    });

    renderRestaurants(filtered);
}

// ==========================================
// EVENTS
// ==========================================

if (searchButton) {
    searchButton.addEventListener("click", searchRestaurants);
}

if (searchInput) {
    searchInput.addEventListener("input", searchRestaurants);
}

// ==========================================
// INITIAL LOAD
// ==========================================

loadRestaurants();
