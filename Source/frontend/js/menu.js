
// ==========================================
// FOODIEHUB - FOOD MENU
// Backend API: /api/food/restaurant/{id}
// Add Cart API: /api/cart/add
// ==========================================

// Read restaurantId from URL
const params = new URLSearchParams(window.location.search);

const restaurantId =
    params.get("restaurantId") || params.get("id");

const foodList = document.getElementById("foodList");
const menuMessage = document.getElementById("menuMessage");

const vegetarianFilter = document.getElementById("vegetarian");
const nonvegFilter = document.getElementById("nonveg");
const seasonalFilter = document.getElementById("seasonal");

const restaurantNameElement =
    document.getElementById("restaurantName");

const restaurantDescriptionElement =
    document.getElementById("restaurantDescription");

const DEFAULT_FOOD_IMAGE =
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800";

// ==========================================
// FOOD IMAGE
// ==========================================

function getFoodImage(food) {
    if (Array.isArray(food.images) && food.images.length > 0) {
        return food.images[0];
    }

    return DEFAULT_FOOD_IMAGE;
}

// ==========================================
// FOOD TYPE
// ==========================================

function isFoodVegetarian(food) {
    return food.isVegetarian === true ||
           food.vegetarian === true;
}

function isFoodSeasonal(food) {
    return food.isSeasonal === true ||
           food.seasonal === true;
}

// ==========================================
// RENDER FOOD MENU
// ==========================================

function renderFoods(foods) {

    foodList.innerHTML = "";

    if (!Array.isArray(foods) || foods.length === 0) {
        foodList.innerHTML =
            '<div class="empty-state">No food items found.</div>';
        return;
    }

    foods.forEach(food => {

        const card = document.createElement("article");
        card.className = "food-card";

        const image = document.createElement("img");
        image.src = getFoodImage(food);
        image.alt = food.name || "Food";

        image.onerror = function () {
            image.onerror = null;
            image.src = DEFAULT_FOOD_IMAGE;
        };

        const content = document.createElement("div");
        content.className = "card-content";

        const name = document.createElement("h3");
        name.textContent = food.name || "Food Item";

        const description = document.createElement("p");
        description.className = "food-description";
        description.textContent =
            food.description || "Fresh and delicious food.";

        const price = document.createElement("p");
        price.className = "food-price";
        price.textContent = "₹" + (food.price ?? 0);

        const meta = document.createElement("div");
        meta.className = "card-meta";

        meta.textContent =
            (isFoodVegetarian(food) ? "🟢 Veg" : "🔴 Non-Veg") +
            (isFoodSeasonal(food) ? " · Seasonal" : "");

        const actions = document.createElement("div");
        actions.className = "food-actions";

        const availability = document.createElement("span");

        const isAvailable = food.available !== false;

        availability.textContent =
            isAvailable ? "Available" : "Unavailable";

        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.textContent = "Add +";
        addButton.disabled = !isAvailable;

        addButton.addEventListener("click", () => {
            addToCart(food.id, addButton);
        });

        actions.append(availability, addButton);

        content.append(
            name,
            description,
            price,
            meta,
            actions
        );

        card.append(image, content);

        foodList.appendChild(card);
    });
}

// ==========================================
// LOAD FOOD MENU
// ==========================================

async function loadMenu() {

    if (!restaurantId) {
        foodList.innerHTML =
            '<div class="empty-state">Restaurant ID missing. Please select a restaurant.</div>';
        return;
    }

    menuMessage.textContent = "";

    foodList.innerHTML =
        '<div class="loading-card">Loading food menu...</div>';

    const vegetarian = vegetarianFilter?.checked || false;
    const nonveg = nonvegFilter?.checked || false;
    const seasonal = seasonalFilter?.checked || false;

    const query = new URLSearchParams({
        vegetarian: String(vegetarian),
        nonveg: String(nonveg),
        seasonal: String(seasonal)
    });

    try {

        const foods = await ApiService.get(
            `/api/food/restaurant/${encodeURIComponent(restaurantId)}?${query.toString()}`
        );

        const foodItems = Array.isArray(foods)
            ? foods
            : (foods?.content || foods?.foods || []);

        renderFoods(foodItems);

    } catch (error) {

        console.error("Food API Error:", error);

        foodList.innerHTML =
            '<div class="empty-state">Unable to load food menu.</div>';

        menuMessage.textContent =
            error.message || "Something went wrong while loading food.";
    }
}

// ==========================================
// ADD TO CART
// ==========================================

async function addToCart(foodId, button) {

    const token = ApiService.getToken();

    if (!token) {
        alert("Please login before adding food to cart.");
        window.location.href = "../login.html";
        return;
    }

    button.disabled = true;
    button.textContent = "Adding...";

    try {

        await ApiService.put("/api/cart/add", {
            menuItemId: foodId,
            quantity: 1,
            ingredients: []
        });

        button.textContent = "Added ✓";

        alert("Food added to cart successfully!");

    } catch (error) {

        console.error("Add to cart error:", error);

        button.textContent = "Add +";

        alert("Unable to add food: " + error.message);

    } finally {

        if (button.textContent === "Adding...") {
            button.textContent = "Add +";
        }

        if (button.textContent !== "Added ✓") {
            button.disabled = false;
        }
    }
}

// ==========================================
// LOAD RESTAURANT DETAILS
// ==========================================

async function loadRestaurantDetails() {

    if (!restaurantId) return;

    try {

        const restaurant = await ApiService.get(
            `/api/restaurants/${encodeURIComponent(restaurantId)}`
        );

        if (restaurantNameElement) {
            restaurantNameElement.textContent =
                restaurant.name || "Restaurant Menu";
        }

        if (restaurantDescriptionElement) {
            restaurantDescriptionElement.textContent =
                restaurant.description ||
                restaurant.address ||
                "Choose your favourite food.";
        }

    } catch (error) {

        console.error("Restaurant details error:", error);
    }
}

// ==========================================
// FILTER EVENTS
// ==========================================

if (vegetarianFilter) {
    vegetarianFilter.addEventListener("change", loadMenu);
}

if (nonvegFilter) {
    nonvegFilter.addEventListener("change", loadMenu);
}

if (seasonalFilter) {
    seasonalFilter.addEventListener("change", loadMenu);
}

// ==========================================
// INITIAL LOAD
// ==========================================

console.log("Restaurant ID:", restaurantId);

loadRestaurantDetails();
loadMenu();
