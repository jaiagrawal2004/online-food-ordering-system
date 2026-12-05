
const restaurantList = document.getElementById("restaurant-list");
const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-btn");

let allRestaurants = [];

const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700";

function getRestaurantImage(restaurant) {
    if (Array.isArray(restaurant.images) && restaurant.images.length > 0) {
        return restaurant.images[0] || DEFAULT_IMAGE;
    }

    return restaurant.image || restaurant.imageUrl || DEFAULT_IMAGE;
}

function renderRestaurants(restaurants) {
    if (!restaurantList) return;

    restaurantList.innerHTML = "";

    if (!Array.isArray(restaurants) || restaurants.length === 0) {
        restaurantList.innerHTML =
            '<div class="empty-state">No restaurants found.</div>';
        return;
    }

    restaurants.forEach(restaurant => {
        const card = document.createElement("article");
        card.className = "restaurant-card";

        const name = restaurant.name || "Restaurant";
        const image = getRestaurantImage(restaurant);
        const description =
            restaurant.description || "Discover delicious food here.";

        const cuisine =
            restaurant.cuisineType || "Multiple cuisines";

        const rating =
            Number(restaurant.numRating) > 0
                ? Number(restaurant.numRating).toFixed(1)
                : "New";

        const isOpen = restaurant.open === true;

        card.innerHTML = `
            <img
                class="restaurant-image"
                src="${image}"
                alt="Restaurant"
            >

            <div class="restaurant-info">
                <h3 class="restaurant-name"></h3>

                <p class="restaurant-description"></p>

                <p class="restaurant-cuisine"></p>

                <div class="restaurant-meta">
                    <span class="restaurant-rating"></span>
                    <span class="restaurant-status"></span>
                </div>

                <button class="view-menu-button" type="button">
                    View Menu →
                </button>
            </div>
        `;

        card.querySelector(".restaurant-name").textContent = name;
        card.querySelector(".restaurant-description").textContent =
            description;
        card.querySelector(".restaurant-cuisine").textContent = cuisine;

        card.querySelector(".restaurant-rating").textContent =
            `⭐ ${rating}`;

        const statusElement =
            card.querySelector(".restaurant-status");

        statusElement.textContent = isOpen ? "Open" : "Closed";
        statusElement.classList.add(
            isOpen ? "restaurant-open" : "restaurant-closed"
        );

        const imageElement = card.querySelector(".restaurant-image");

        imageElement.addEventListener("error", function () {
            this.src = DEFAULT_IMAGE;
        });

        card.querySelector(".view-menu-button")
            .addEventListener("click", function () {
                window.location.href =
                    `menu.html?restaurantId=${encodeURIComponent(restaurant.id)}`;
            });

        restaurantList.appendChild(card);
    });
}

async function loadRestaurants() {
    if (!restaurantList) return;

    restaurantList.innerHTML =
        '<div class="loading">Loading restaurants...</div>';

    try {
        const result = await ApiService.get(API.restaurants);

        allRestaurants = Array.isArray(result)
            ? result
            : result.content || result.restaurants || [];

        renderRestaurants(allRestaurants);

    } catch (error) {
        console.error("Restaurant API error:", error);

        restaurantList.innerHTML = `
            <div class="error-state">
                Unable to load restaurants.
                Please check your backend connection.
                <p>${error.message}</p>
            </div>
        `;
    }
}

function searchRestaurants() {
    if (!searchInput) return;

    const query = searchInput.value.trim().toLowerCase();

    const filtered = allRestaurants.filter(restaurant => {
        const name = (restaurant.name || "").toLowerCase();

        const cuisine =
            (restaurant.cuisineType || "").toLowerCase();

        const description =
            (restaurant.description || "").toLowerCase();

        return (
            name.includes(query) ||
            cuisine.includes(query) ||
            description.includes(query)
        );
    });

    renderRestaurants(filtered);
}

if (searchButton) {
    searchButton.addEventListener("click", searchRestaurants);
}

if (searchInput) {
    searchInput.addEventListener("input", searchRestaurants);
}

loadRestaurants();
