
/* ==========================================
   FOODIEHUB CUSTOMER FAVORITES
========================================== */

const favoritesList = document.getElementById("favoritesList");
const favoritesCount = document.getElementById("favoritesCount");
const favoritesMessage = document.getElementById("favoritesMessage");
const refreshButton = document.getElementById("refreshFavorites");
const logoutButton = document.getElementById("logoutButton");
const loginLink = document.getElementById("loginLink");

const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700";

let allFavorites = [];

/* ------------------------------------------
   AUTHENTICATION
------------------------------------------ */

function checkAuthentication() {
    const token = ApiService.getToken();

    if (!token) {
        favoritesList.innerHTML = `
            <div class="favorites-empty">
                <h3>Please Login First</h3>
                <p>Login to view your favorite restaurants.</p>
                <a href="../login.html" class="explore-button">
                    Login Now
                </a>
            </div>
        `;

        favoritesCount.textContent = "Login required";
        loginLink.hidden = false;
        logoutButton.hidden = true;

        return false;
    }

    loginLink.hidden = true;
    logoutButton.hidden = false;

    return true;
}

/* ------------------------------------------
   HELPERS
------------------------------------------ */

function getRestaurantId(restaurant) {
    return restaurant.id ?? restaurant.restaurantId ?? null;
}

function getRestaurantName(restaurant) {
    return restaurant.name || restaurant.title || "Restaurant";
}

function getRestaurantImage(restaurant) {
    if (
        Array.isArray(restaurant.images) &&
        restaurant.images.length > 0
    ) {
        return restaurant.images[0] || DEFAULT_IMAGE;
    }

    return restaurant.image || restaurant.imageUrl || DEFAULT_IMAGE;
}

function showMessage(message, type = "error") {
    favoritesMessage.textContent = message;
    favoritesMessage.className =
        type === "success"
            ? "favorites-message success"
            : "favorites-message";
}

function getFavoritesFromProfile(profile) {
    const user = profile?.user || profile?.data || profile;

    if (Array.isArray(user?.favorites)) {
        return user.favorites;
    }

    return [];
}

/* ------------------------------------------
   LOAD FAVORITES
------------------------------------------ */

async function loadFavorites() {
    if (!checkAuthentication()) return;

    favoritesList.innerHTML = `
        <div class="favorites-loading">
            Loading your favorite restaurants...
        </div>
    `;

    favoritesCount.textContent = "Loading favorites...";
    showMessage("");

    try {
        const profile = await ApiService.get("/api/users/profile");

        allFavorites = getFavoritesFromProfile(profile);

        renderFavorites(allFavorites);

    } catch (error) {
        console.error("Favorites loading error:", error);

        favoritesCount.textContent = "Unable to load favorites";

        favoritesList.innerHTML = `
            <div class="favorites-error">
                <h3>Unable to load favorites</h3>
                <p></p>
                <button type="button" class="refresh-button" id="retryFavorites">
                    Try Again
                </button>
            </div>
        `;

        favoritesList.querySelector("p").textContent =
            error.message || "Something went wrong.";

        document.getElementById("retryFavorites")
            .addEventListener("click", loadFavorites);
    }
}

/* ------------------------------------------
   RENDER FAVORITES
------------------------------------------ */

function renderFavorites(favorites) {
    favoritesList.innerHTML = "";

    favoritesCount.textContent =
        `${favorites.length} favorite restaurant(s)`;

    if (!favorites.length) {
        favoritesList.innerHTML = `
            <div class="favorites-empty">
                <h3>No Favorites Yet ❤️</h3>
                <p>
                    You haven't added any restaurants to your favorites.
                    Explore restaurants and save the ones you love.
                </p>
                <a href="restaurants.html" class="explore-button">
                    Explore Restaurants →
                </a>
            </div>
        `;

        return;
    }

    favorites.forEach(restaurant => {
        const restaurantId = getRestaurantId(restaurant);

        const card = document.createElement("article");
        card.className = "favorite-card";

        const image = document.createElement("img");
        image.className = "favorite-image";
        image.src = getRestaurantImage(restaurant);
        image.alt = getRestaurantName(restaurant);
        image.loading = "lazy";

        image.addEventListener("error", function () {
            this.onerror = null;
            this.src = DEFAULT_IMAGE;
        });

        const content = document.createElement("div");
        content.className = "favorite-content";

        const name = document.createElement("h3");
        name.textContent = getRestaurantName(restaurant);

        const description = document.createElement("p");
        description.className = "favorite-description";
        description.textContent =
            restaurant.description || "Discover delicious food here.";

        const meta = document.createElement("div");
        meta.className = "favorite-meta";

        const cuisine = document.createElement("span");
        cuisine.className = "favorite-cuisine";
        cuisine.textContent =
            restaurant.cuisineType || restaurant.cuisine || "Multiple cuisines";

        const status = document.createElement("span");
        status.className = "favorite-status";

        const isOpen =
            restaurant.open === true ||
            restaurant.isOpen === true;

        status.textContent = isOpen ? "Open" : "Status unavailable";
        status.classList.add(isOpen ? "open" : "closed");

        meta.append(cuisine, status);

        const actions = document.createElement("div");
        actions.className = "favorite-actions";

        const viewButton = document.createElement("a");
        viewButton.className = "view-menu-button";
        viewButton.textContent = "View Menu →";

        if (restaurantId !== null && restaurantId !== undefined) {
            viewButton.href =
                `menu.html?restaurantId=${encodeURIComponent(restaurantId)}`;
        } else {
            viewButton.href = "restaurants.html";
        }

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-favorite-button";
        removeButton.textContent = "♥ Remove";

        removeButton.disabled =
            restaurantId === null || restaurantId === undefined;

        removeButton.addEventListener("click", () => {
            removeFavorite(restaurantId, removeButton);
        });

        actions.append(viewButton, removeButton);

        content.append(name, description, meta, actions);
        card.append(image, content);

        favoritesList.appendChild(card);
    });
}

/* ------------------------------------------
   REMOVE FAVORITE
   Backend endpoint toggles add/remove.
------------------------------------------ */

async function removeFavorite(restaurantId, button) {
    if (restaurantId === null || restaurantId === undefined) {
        showMessage("Restaurant ID not found.");
        return;
    }

    const confirmed = window.confirm(
        "Are you sure you want to remove this restaurant from favorites?"
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Removing...";

    try {
        await ApiService.put(
            `/api/restaurants/${encodeURIComponent(restaurantId)}/add-favorites`,
            null
        );

        allFavorites = allFavorites.filter(
            restaurant =>
                String(getRestaurantId(restaurant)) !== String(restaurantId)
        );

        renderFavorites(allFavorites);
        showMessage("Restaurant removed from favorites.", "success");

    } catch (error) {
        console.error("Remove favorite error:", error);

        button.disabled = false;
        button.textContent = "♥ Remove";

        showMessage(
            error.message || "Unable to remove favorite restaurant."
        );
    }
}

/* ------------------------------------------
   EVENTS
------------------------------------------ */

if (refreshButton) {
    refreshButton.addEventListener("click", loadFavorites);
}

if (logoutButton) {
    logoutButton.addEventListener("click", function () {
        ApiService.clearToken();
        sessionStorage.removeItem("role");

        window.location.href = "../login.html";
    });
}

/* ------------------------------------------
   INITIAL LOAD
------------------------------------------ */

loadFavorites();
