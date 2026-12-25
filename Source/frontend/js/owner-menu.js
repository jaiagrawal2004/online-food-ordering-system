
// ==========================================
// FOODIEHUB - RESTAURANT OWNER FOOD MENU
// Connected with Spring Boot APIs
// ==========================================

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token) {
    window.location.href = "../login.html";
}

if (
    role &&
    role !== "ROLE_RESTAURANT_OWNER" &&
    role !== "ROLE_ADMIN"
) {
    window.location.href = "../login.html";
}

var API_BASE_URL = window.API_BASE_URL || "http://localhost:5454/api/owner"; window.API_BASE_URL = API_BASE_URL;

const formPanel = document.getElementById("foodFormPanel");
const foodForm = document.getElementById("foodForm");
const foodGrid = document.getElementById("foodItemsGrid");
const foodMessage = document.getElementById("foodMessage");

const categorySelect = document.getElementById("foodCategory");

let foodItems = [];
let categories = [];
let editingFood = null;

// ==========================================
// API HELPER
// ==========================================

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const responseText = await response.text();

    let data = null;

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = responseText;
        }
    }

    if (!response.ok) {
        const message =
            typeof data === "string"
                ? data
                : data?.message || data?.error || `Request failed (${response.status})`;

        throw new Error(message);
    }

    return data;
}

// ==========================================
// MESSAGE
// ==========================================

function showMessage(message, isError = false) {

    foodMessage.textContent = message;

    foodMessage.style.color = isError ? "#dc2626" : "";
}

// ==========================================
// NORMALIZE BACKEND FOOD DATA
// ==========================================

function normalizeFood(food) {

    const category = food.foodCategory || {};

    return {
        id: food.id,
        name: food.name || "",
        description: food.description || "",
        price: Number(food.price || 0),
        categoryId: category.id || "",
        category: category.name || "Uncategorized",
        image: Array.isArray(food.images) ? food.images[0] || "" : "",
        images: Array.isArray(food.images) ? food.images : [],
        vegetarian: food.vegetarian ?? food.isVegetarian ?? false,
        seasonal: food.seasonal ?? food.isSeasonal ?? false,
        available: food.available === true
    };
}

// ==========================================
// LOAD CATEGORIES
// ==========================================

async function loadCategories() {

    try {

        categories = await apiRequest("/food-categories");

        categorySelect.innerHTML =
            '<option value="">Select Category</option>';

        if (!Array.isArray(categories) || categories.length === 0) {

            categorySelect.innerHTML =
                '<option value="">No categories available</option>';

            return;
        }

        categories.forEach(category => {

            const option = document.createElement("option");

            option.value = category.id;
            option.textContent = category.name;

            categorySelect.appendChild(option);
        });

    } catch (error) {

        console.error("Category loading error:", error);

        categorySelect.innerHTML =
            '<option value="">Unable to load categories</option>';

        showMessage("Unable to load categories: " + error.message, true);
    }
}

// ==========================================
// LOAD FOODS
// ==========================================

async function loadFoods() {

    foodGrid.innerHTML = '<div class="food-empty">Loading food items...</div>';

    try {

        const data = await apiRequest("/foods");

        foodItems = Array.isArray(data)
            ? data.map(normalizeFood)
            : [];

        renderFoodItems();

        showMessage(
            foodItems.length
                ? "Food menu loaded successfully."
                : "No food items found. Add your first food item."
        );

    } catch (error) {

        console.error("Food loading error:", error);

        foodGrid.innerHTML =
            '<div class="food-empty">Unable to load food items.</div>';

        showMessage("Food loading failed: " + error.message, true);
    }
}

// ==========================================
// OPEN FORM
// ==========================================

function openForm(item = null) {

    editingFood = item;

    formPanel.hidden = false;
    foodForm.reset();

    document.getElementById("foodId").value = "";

    if (item) {

        document.getElementById("formHeading").textContent =
            "Edit Food Item";

        document.getElementById("foodId").value = item.id;
        document.getElementById("foodName").value = item.name;
        document.getElementById("foodPrice").value = item.price;
        document.getElementById("foodCategory").value = item.categoryId;
        document.getElementById("foodImage").value = item.image;
        document.getElementById("foodDescription").value = item.description;

        document.getElementById("foodType").value =
            String(item.vegetarian);

        document.getElementById("foodSeasonal").value =
            String(item.seasonal);

        document.getElementById("foodAvailable").checked =
            item.available;

    } else {

        document.getElementById("formHeading").textContent =
            "Add New Food";

        document.getElementById("foodAvailable").checked = true;
    }

    formPanel.scrollIntoView({ behavior: "smooth" });
}

// ==========================================
// CLOSE FORM
// ==========================================

function closeForm() {

    formPanel.hidden = true;
    foodForm.reset();
    editingFood = null;
}

// ==========================================
// SUMMARY
// ==========================================

function updateSummary() {

    document.getElementById("totalFoodCount").textContent =
        foodItems.length;

    document.getElementById("availableFoodCount").textContent =
        foodItems.filter(item => item.available).length;

    document.getElementById("unavailableFoodCount").textContent =
        foodItems.filter(item => !item.available).length;
}

// ==========================================
// RENDER FOOD CARDS
// ==========================================

function renderFoodItems() {

    const search =
        document.getElementById("foodSearch").value.trim().toLowerCase();

    const filter =
        document.getElementById("foodFilter").value;

    const filteredItems = foodItems.filter(item => {

        const matchesSearch =
            item.name.toLowerCase().includes(search) ||
            item.category.toLowerCase().includes(search);

        const matchesFilter =
            filter === "all" ||
            (filter === "available" && item.available) ||
            (filter === "unavailable" && !item.available);

        return matchesSearch && matchesFilter;
    });

    foodGrid.innerHTML = "";

    if (filteredItems.length === 0) {

        foodGrid.innerHTML =
            '<div class="food-empty">No food items found.</div>';

        updateSummary();
        return;
    }

    filteredItems.forEach(item => {

        const card = document.createElement("article");
        card.className = "food-item-card";

        const image = document.createElement("img");

        image.className = "food-item-image";
        image.src = item.image || "https://placehold.co/600x400?text=Food+Item";
        image.alt = item.name;

        image.onerror = () => {
            image.src = "https://placehold.co/600x400?text=Food+Item";
        };

        const content = document.createElement("div");
        content.className = "food-item-content";

        const top = document.createElement("div");
        top.className = "food-item-top";

        const titleArea = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = item.name;

        const category = document.createElement("p");
        category.className = "food-item-category";
        category.textContent = item.category;

        titleArea.append(title, category);

        const status = document.createElement("span");

        status.className =
            "food-item-status " +
            (item.available ? "available" : "unavailable");

        status.textContent =
            item.available ? "Available" : "Unavailable";

        top.append(titleArea, status);

        const price = document.createElement("div");
        price.className = "food-item-price";
        price.textContent = "₹" + item.price;

        const description = document.createElement("p");
        description.className = "food-item-description";
        description.textContent = item.description;

        const actions = document.createElement("div");
        actions.className = "food-item-actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-food";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => openForm(item));

        const availabilityButton = document.createElement("button");

        availabilityButton.className = "edit-food";

        availabilityButton.textContent =
            item.available ? "Mark Unavailable" : "Mark Available";

        availabilityButton.addEventListener("click", () => {
            toggleAvailability(item.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-food";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteFood(item.id);
        });

        actions.append(editButton, availabilityButton, deleteButton);

        content.append(top, price, description, actions);
        card.append(image, content);

        foodGrid.appendChild(card);
    });

    updateSummary();
}

// ==========================================
// SAVE FOOD - ADD / EDIT
// ==========================================

foodForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const id = document.getElementById("foodId").value;

    const name =
        document.getElementById("foodName").value.trim();

    const description =
        document.getElementById("foodDescription").value.trim();

    const price =
        Number(document.getElementById("foodPrice").value);

    const categoryId =
        Number(document.getElementById("foodCategory").value);

    const image =
        document.getElementById("foodImage").value.trim();

    const vegetarian =
        document.getElementById("foodType").value === "true";

    const seasonal =
        document.getElementById("foodSeasonal").value === "true";

    const available =
        document.getElementById("foodAvailable").checked;

    if (
        !name ||
        !description ||
        !categoryId ||
        !Number.isInteger(price) ||
        price <= 0
    ) {

        showMessage(
            "Please enter valid details. Price must be a positive whole number.",
            true
        );

        return;
    }

    const requestData = {
        name,
        description,
        price,
        categoryId,
        images: image ? [image] : [],
        vegetarian,
        seasonal,
        ingredients: []
    };

    const submitButton =
        foodForm.querySelector('button[type="submit"]');

    submitButton.disabled = true;
    submitButton.textContent = "Saving...";

    try {

        if (id) {

            await apiRequest(`/foods/${id}`, {
                method: "PUT",
                body: JSON.stringify(requestData)
            });

            // Availability is handled by its separate API.
            if (editingFood && editingFood.available !== available) {

                await apiRequest(`/foods/${id}/availability`, {
                    method: "PATCH"
                });
            }

            showMessage("Food item updated successfully.");

        } else {

            await apiRequest("/foods", {
                method: "POST",
                body: JSON.stringify(requestData)
            });

            showMessage("Food item added successfully.");
        }

        closeForm();

        await loadFoods();

    } catch (error) {

        console.error("Save food error:", error);

        showMessage("Unable to save food: " + error.message, true);

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Save Food Item";
    }
});

// ==========================================
// DELETE FOOD
// ==========================================

async function deleteFood(id) {

    if (!confirm("Are you sure you want to delete this food item?")) {
        return;
    }

    try {

        await apiRequest(`/foods/${id}`, {
            method: "DELETE"
        });

        showMessage("Food item deleted successfully.");

        await loadFoods();

    } catch (error) {

        console.error("Delete food error:", error);

        showMessage("Unable to delete food: " + error.message, true);
    }
}

// ==========================================
// TOGGLE AVAILABILITY
// ==========================================

async function toggleAvailability(id) {

    try {

        await apiRequest(`/foods/${id}/availability`, {
            method: "PATCH"
        });

        showMessage("Food availability updated successfully.");

        await loadFoods();

    } catch (error) {

        console.error("Availability error:", error);

        showMessage("Unable to update availability: " + error.message, true);
    }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

document.getElementById("openAddForm")
    .addEventListener("click", () => openForm());

document.getElementById("closeForm")
    .addEventListener("click", closeForm);

document.getElementById("cancelForm")
    .addEventListener("click", closeForm);

document.getElementById("foodSearch")
    .addEventListener("input", renderFoodItems);

document.getElementById("foodFilter")
    .addEventListener("change", renderFoodItems);

document.getElementById("menuButton")
    .addEventListener("click", () => {
        document.getElementById("ownerSidebar").classList.toggle("show");
    });

document.getElementById("logoutButton")
    .addEventListener("click", () => {

        if (typeof ApiService !== "undefined") {
            ApiService.clearToken();
        } else {
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("role");
        }

        window.location.href = "../login.html";
    });

// ==========================================
// INITIALIZE PAGE
// ==========================================

async function initializeFoodMenu() {

    await loadCategories();
    await loadFoods();
}

initializeFoodMenu();
