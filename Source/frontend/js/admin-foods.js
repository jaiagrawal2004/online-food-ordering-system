
/* =====================================================
   FOODIEHUB - ADMIN FOODS MANAGEMENT
   Backend: Spring Boot
   API: /api/admin/food
===================================================== */

const ADMIN_FOOD_API = "/api/admin/food";
const CATEGORY_API = "/api/category/restaurant/";

let allFoods = [];

// DOM ELEMENTS
const totalFoods = document.getElementById("totalFoods");
const availableFoods = document.getElementById("availableFoods");
const unavailableFoods = document.getElementById("unavailableFoods");

const foodsTableBody = document.getElementById("foodsTableBody");

const searchFood = document.getElementById("searchFood");
const categoryFilter = document.getElementById("categoryFilter");
const availabilityFilter = document.getElementById("availabilityFilter");

const refreshBtn = document.getElementById("refreshBtn");
const addFoodBtn = document.getElementById("addFoodBtn");

const foodModal = document.getElementById("foodModal");
const modalTitle = document.getElementById("modalTitle");
const foodForm = document.getElementById("foodForm");

const foodId = document.getElementById("foodId");
const foodName = document.getElementById("foodName");
const foodDescription = document.getElementById("foodDescription");
const foodPrice = document.getElementById("foodPrice");
const foodCategory = document.getElementById("foodCategory");
const restaurantId = document.getElementById("restaurantId");
const foodImage = document.getElementById("foodImage");

const isVegetarian = document.getElementById("isVegetarian");
const isAvailable = document.getElementById("isAvailable");

const saveFoodBtn = document.getElementById("saveFoodBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelBtn = document.getElementById("cancelBtn");
const logoutBtn = document.getElementById("logoutBtn");


// =====================================================
// HELPER FUNCTIONS
// =====================================================

function getFoodId(food) {
    return food.id ?? food.foodId;
}

function getCategory(food) {
    return food.foodCategory || food.category || {};
}

function getRestaurant(food) {
    return food.restaurant || {};
}

function getFoodAvailable(food) {
    return food.available ?? false;
}

function getFoodVegetarian(food) {
    return food.vegetarian ?? food.isVegetarian ?? false;
}

function getFoodImages(food) {
    return food.images || [];
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showError(message) {
    alert(message);
}


// =====================================================
// LOAD ALL FOODS
// =====================================================

async function loadFoods() {

    foodsTableBody.innerHTML = `
        <tr>
            <td colspan="6" class="empty-message">
                Loading foods...
            </td>
        </tr>
    `;

    try {

        const response = await ApiService.get(ADMIN_FOOD_API);

        if (!Array.isArray(response)) {
            throw new Error("Invalid foods response received from backend.");
        }

        allFoods = response;

        updateStatistics();
        populateCategoryFilter();
        renderFoods();

    } catch (error) {

        console.error("Load foods error:", error);

        allFoods = [];

        updateStatistics();

        foodsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}


// =====================================================
// UPDATE STATISTICS
// =====================================================

function updateStatistics() {

    const total = allFoods.length;

    const available = allFoods.filter(
        food => getFoodAvailable(food)
    ).length;

    const unavailable = total - available;

    totalFoods.textContent = total;
    availableFoods.textContent = available;
    unavailableFoods.textContent = unavailable;
}


// =====================================================
// CATEGORY FILTER
// =====================================================

function populateCategoryFilter() {

    const categories = new Map();

    allFoods.forEach(food => {

        const category = getCategory(food);

        if (category.id != null && category.name) {
            categories.set(String(category.id), category.name);
        }
    });

    categoryFilter.innerHTML = `
        <option value="">All Categories</option>
    `;

    categories.forEach((name, id) => {

        categoryFilter.innerHTML += `
            <option value="${escapeHTML(id)}">
                ${escapeHTML(name)}
            </option>
        `;
    });
}


// =====================================================
// RENDER FOODS
// =====================================================

function renderFoods() {

    const keyword = searchFood.value.trim().toLowerCase();

    const selectedCategory = categoryFilter.value;

    const selectedAvailability = availabilityFilter.value;

    const filteredFoods = allFoods.filter(food => {

        const category = getCategory(food);
        const restaurant = getRestaurant(food);

        const matchesSearch =
            (food.name || "").toLowerCase().includes(keyword) ||
            (restaurant.name || "").toLowerCase().includes(keyword) ||
            (category.name || "").toLowerCase().includes(keyword);

        const matchesCategory =
            !selectedCategory ||
            String(category.id) === selectedCategory;

        const matchesAvailability =
            selectedAvailability === "" ||
            String(getFoodAvailable(food)) === selectedAvailability;

        return matchesSearch && matchesCategory && matchesAvailability;
    });

    if (filteredFoods.length === 0) {

        foodsTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    No food items found.
                </td>
            </tr>
        `;

        return;
    }

    foodsTableBody.innerHTML = filteredFoods.map(food => {

        const id = getFoodId(food);
        const restaurant = getRestaurant(food);
        const category = getCategory(food);
        const available = getFoodAvailable(food);

        return `
            <tr>
                <td>
                    <strong>${escapeHTML(food.name)}</strong>
                </td>

                <td>
                    ${escapeHTML(restaurant.name || "N/A")}
                </td>

                <td>
                    ${escapeHTML(category.name || "N/A")}
                </td>

                <td>
                    ₹${escapeHTML(food.price ?? 0)}
                </td>

                <td>
                    <span class="availability-badge ${
                        available ? "available" : "unavailable"
                    }">
                        ${available ? "Available" : "Unavailable"}
                    </span>
                </td>

                <td>
                    <button
                        class="action-btn edit-btn"
                        data-action="edit"
                        data-id="${escapeHTML(id)}">
                        Edit
                    </button>

                    <button
                        class="action-btn toggle-btn"
                        data-action="toggle"
                        data-id="${escapeHTML(id)}">
                        ${available ? "Disable" : "Enable"}
                    </button>

                    <button
                        class="action-btn delete-btn"
                        data-action="delete"
                        data-id="${escapeHTML(id)}">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}


// =====================================================
// OPEN ADD FOOD MODAL
// =====================================================

function openAddFoodModal() {

    foodForm.reset();

    foodId.value = "";

    foodCategory.innerHTML = `
        <option value="">Select Category</option>
    `;

    isAvailable.checked = true;

    modalTitle.textContent = "Add New Food";
    saveFoodBtn.textContent = "Save Food";

    foodModal.classList.remove("hidden");
}


// =====================================================
// CLOSE MODAL
// =====================================================

function closeModal() {

    foodModal.classList.add("hidden");

    foodForm.reset();

    foodId.value = "";

    foodCategory.innerHTML = `
        <option value="">Select Category</option>
    `;
}


// =====================================================
// LOAD RESTAURANT CATEGORIES
// =====================================================

async function loadRestaurantCategories(selectedCategoryId = null) {

    const id = restaurantId.value.trim();

    foodCategory.innerHTML = `
        <option value="">Loading categories...</option>
    `;

    if (!id || Number(id) <= 0) {

        foodCategory.innerHTML = `
            <option value="">Select Category</option>
        `;

        return;
    }

    try {

        const categories = await ApiService.get(
            CATEGORY_API + encodeURIComponent(id)
        );

        if (!Array.isArray(categories)) {
            throw new Error("Invalid categories response.");
        }

        foodCategory.innerHTML = `
            <option value="">Select Category</option>
        `;

        categories.forEach(category => {

            const option = document.createElement("option");

            option.value = category.id;
            option.textContent = category.name;

            foodCategory.appendChild(option);
        });

        if (selectedCategoryId != null) {
            foodCategory.value = String(selectedCategoryId);
        }

        if (categories.length === 0) {
            foodCategory.innerHTML = `
                <option value="">No categories found</option>
            `;
        }

    } catch (error) {

        console.error("Category loading error:", error);

        foodCategory.innerHTML = `
            <option value="">Unable to load categories</option>
        `;
    }
}


// =====================================================
// EDIT FOOD
// =====================================================

async function editFood(id) {

    const food = allFoods.find(
        item => String(getFoodId(item)) === String(id)
    );

    if (!food) {
        showError("Food not found.");
        return;
    }

    foodForm.reset();

    foodId.value = getFoodId(food);

    foodName.value = food.name || "";
    foodDescription.value = food.description || "";
    foodPrice.value = food.price ?? "";

    restaurantId.value = getRestaurant(food).id || "";

    foodImage.value = getFoodImages(food)[0] || "";

    isVegetarian.checked = getFoodVegetarian(food);
    isAvailable.checked = getFoodAvailable(food);

    modalTitle.textContent = "Edit Food";
    saveFoodBtn.textContent = "Update Food";

    foodModal.classList.remove("hidden");

    await loadRestaurantCategories(
        getCategory(food).id
    );
}


// =====================================================
// SAVE FOOD - CREATE / UPDATE
// =====================================================

async function saveFood(event) {

    event.preventDefault();

    const name = foodName.value.trim();
    const description = foodDescription.value.trim();

    const price = Number(foodPrice.value);
    const categoryId = Number(foodCategory.value);
    const restaurant = Number(restaurantId.value);

    if (!name || !description) {
        showError("Please enter food name and description.");
        return;
    }

    if (!Number.isFinite(price) || price <= 0) {
        showError("Please enter a valid food price.");
        return;
    }

    if (!categoryId || !restaurant) {
        showError("Please select a restaurant and category.");
        return;
    }

    const payload = {

        name: name,

        description: description,

        price: Math.round(price),

        categoryId: categoryId,

        restaurantId: restaurant,

        images: foodImage.value.trim()
            ? [foodImage.value.trim()]
            : [],

        vegetarian: isVegetarian.checked,

        seasonal: false,

        ingredients: []
    };

    const editing = Boolean(foodId.value);

    const endpoint = editing
        ? `${ADMIN_FOOD_API}/${foodId.value}`
        : ADMIN_FOOD_API;

    const originalButtonText = saveFoodBtn.textContent;

    saveFoodBtn.disabled = true;
    saveFoodBtn.textContent = "Saving...";

    try {

        const savedFood = editing
            ? await ApiService.put(endpoint, payload)
            : await ApiService.post(endpoint, payload);

        // Backend createFood sets availability true.
        // Backend updateFood does not modify availability.
        const savedId = getFoodId(savedFood);

        if (!isAvailable.checked && savedId != null) {

            const currentlyAvailable = getFoodAvailable(savedFood);

            if (currentlyAvailable) {
                await ApiService.patch(
                    `${ADMIN_FOOD_API}/${savedId}/availability`
                );
            }
        }

        alert(editing
            ? "Food updated successfully!"
            : "Food added successfully!"
        );

        closeModal();

        await loadFoods();

    } catch (error) {

        console.error("Save food error:", error);

        showError(error.message || "Unable to save food.");

    } finally {

        saveFoodBtn.disabled = false;
        saveFoodBtn.textContent = originalButtonText;
    }
}


// =====================================================
// TOGGLE AVAILABILITY
// =====================================================

async function toggleAvailability(id) {

    const food = allFoods.find(
        item => String(getFoodId(item)) === String(id)
    );

    if (!food) return;

    const action = getFoodAvailable(food)
        ? "make this food unavailable"
        : "make this food available";

    if (!confirm(`Are you sure you want to ${action}?`)) {
        return;
    }

    try {

        await ApiService.patch(
            `${ADMIN_FOOD_API}/${id}/availability`
        );

        await loadFoods();

    } catch (error) {

        console.error("Availability error:", error);

        showError(error.message);
    }
}


// =====================================================
// DELETE FOOD
// =====================================================

async function deleteFood(id) {

    if (!confirm("Are you sure you want to delete this food?")) {
        return;
    }

    try {

        await ApiService.delete(
            `${ADMIN_FOOD_API}/${id}`
        );

        alert("Food deleted successfully!");

        await loadFoods();

    } catch (error) {

        console.error("Delete food error:", error);

        showError(error.message);
    }
}


// =====================================================
// TABLE ACTIONS
// =====================================================

foodsTableBody.addEventListener("click", async event => {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "edit") {
        await editFood(id);
    }

    if (action === "toggle") {
        await toggleAvailability(id);
    }

    if (action === "delete") {
        await deleteFood(id);
    }
});


// =====================================================
// EVENT LISTENERS
// =====================================================

addFoodBtn.addEventListener("click", openAddFoodModal);

closeModalBtn.addEventListener("click", closeModal);

cancelBtn.addEventListener("click", closeModal);

foodForm.addEventListener("submit", saveFood);

refreshBtn.addEventListener("click", loadFoods);

searchFood.addEventListener("input", renderFoods);

categoryFilter.addEventListener("change", renderFoods);

availabilityFilter.addEventListener("change", renderFoods);

restaurantId.addEventListener("change", () => {
    loadRestaurantCategories();
});

logoutBtn.addEventListener("click", () => {

    ApiService.clearToken();

    window.location.href = "../login.html";
});


// Close modal when clicking outside
foodModal.addEventListener("click", event => {

    if (event.target === foodModal) {
        closeModal();
    }
});


// =====================================================
// INITIALIZE ADMIN FOODS PAGE
// =====================================================

if (document.readyState === "loading") {

    document.addEventListener("DOMContentLoaded", loadFoods);

} else {

    loadFoods();
}
