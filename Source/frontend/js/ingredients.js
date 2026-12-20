
/* =====================================================
   FOODIEHUB - OWNER INGREDIENTS MANAGEMENT
   Backend: Spring Boot
   API: /api/owner/ingredients
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // ELEMENTS
    // ==========================================

    const categoryForm = document.getElementById("categoryForm");
    const ingredientForm = document.getElementById("ingredientForm");

    const categoryName = document.getElementById("categoryName");
    const ingredientName = document.getElementById("ingredientName");
    const ingredientCategory = document.getElementById("ingredientCategory");

    const ingredientsTable = document.getElementById("ingredientsTable");
    const searchInput = document.getElementById("searchInput");
    const filterStock = document.getElementById("filterStock");

    const message = document.getElementById("message");

    const categoryBtn = document.getElementById("categoryBtn");
    const ingredientBtn = document.getElementById("ingredientBtn");

    const categoryBtnText = document.getElementById("categoryBtnText");
    const ingredientBtnText = document.getElementById("ingredientBtnText");

    const refreshBtn = document.getElementById("refreshBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    let ingredients = [];
    let categories = [];

    // ==========================================
    // AUTHENTICATION
    // ==========================================

    if (typeof ApiService === "undefined") {
        alert("API service not found. Check api.js.");
        return;
    }

    const token = ApiService.getToken();
    const role = sessionStorage.getItem("role");

    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (role !== "ROLE_RESTAURANT_OWNER") {
        alert("Access denied! Only restaurant owners can access this page.");
        window.location.href = "../login.html";
        return;
    }

    // ==========================================
    // API ENDPOINTS
    // ==========================================

    const API = {
        ingredients: "/api/owner/ingredients",
        categories: "/api/owner/ingredients/categories"
    };

    // ==========================================
    // MESSAGE
    // ==========================================

    function showMessage(text, type = "success") {

        message.textContent = text;
        message.className = "message " + type;

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        setTimeout(() => {
            message.textContent = "";
            message.className = "message";
        }, 4000);
    }

    // ==========================================
    // HTML ESCAPE
    // ==========================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // ==========================================
    // LOAD CATEGORIES
    // ==========================================

    async function loadCategories() {

        ingredientCategory.innerHTML =
            '<option value="">Loading categories...</option>';

        try {

            const response = await ApiService.get(API.categories);

            categories = Array.isArray(response) ? response : [];

            ingredientCategory.innerHTML =
                '<option value="">Select Category</option>';

            categories.forEach(category => {

                const option = document.createElement("option");

                option.value = category.id;
                option.textContent = category.name;

                ingredientCategory.appendChild(option);
            });

            document.getElementById("totalCategories").textContent =
                categories.length;

            if (categories.length === 0) {
                ingredientCategory.innerHTML =
                    '<option value="">Create a category first</option>';
            }

        } catch (error) {

            console.error("Category loading error:", error);

            ingredientCategory.innerHTML =
                '<option value="">Failed to load categories</option>';

            showMessage(
                error.message || "Unable to load categories.",
                "error"
            );
        }
    }

    // ==========================================
    // LOAD INGREDIENTS
    // ==========================================

    async function loadIngredients() {

        ingredientsTable.innerHTML = `
            <tr>
                <td colspan="5" class="empty-row">
                    Loading ingredients...
                </td>
            </tr>
        `;

        try {

            const response = await ApiService.get(API.ingredients);

            ingredients = Array.isArray(response) ? response : [];

            renderIngredients();

            updateStatistics();

        } catch (error) {

            console.error("Ingredients loading error:", error);

            ingredientsTable.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-row">
                        Unable to load ingredients.
                    </td>
                </tr>
            `;

            showMessage(
                error.message || "Failed to load ingredients.",
                "error"
            );
        }
    }

    // ==========================================
    // UPDATE STATISTICS
    // ==========================================

    function updateStatistics() {

        const total = ingredients.length;

        const inStock = ingredients.filter(
            item => item.inStock === true
        ).length;

        const outStock = total - inStock;

        document.getElementById("totalIngredients").textContent = total;

        document.getElementById("inStockCount").textContent = inStock;

        document.getElementById("outStockCount").textContent = outStock;

        document.getElementById("totalCategories").textContent =
            categories.length;
    }

    // ==========================================
    // RENDER INGREDIENTS
    // ==========================================

    function renderIngredients() {

        const search = searchInput.value.trim().toLowerCase();

        const stockFilter = filterStock.value;

        const filtered = ingredients.filter(item => {

            const name = (item.name || "").toLowerCase();

            const category = (
                item.category?.name || ""
            ).toLowerCase();

            const matchesSearch =
                name.includes(search) ||
                category.includes(search);

            const matchesStock =
                stockFilter === "all" ||
                (stockFilter === "in" && item.inStock === true) ||
                (stockFilter === "out" && item.inStock === false);

            return matchesSearch && matchesStock;
        });

        if (filtered.length === 0) {

            ingredientsTable.innerHTML = "";

            document.getElementById("emptyMessage").hidden = false;

            return;
        }

        document.getElementById("emptyMessage").hidden = true;

        ingredientsTable.innerHTML = filtered.map((item, index) => {

            const inStock = item.inStock === true;

            return `
                <tr>
                    <td>${index + 1}</td>

                    <td class="ingredient-name">
                        🥬 ${escapeHTML(item.name)}
                    </td>

                    <td>
                        ${escapeHTML(item.category?.name || "Uncategorized")}
                    </td>

                    <td>
                        <span class="stock-badge ${
                            inStock ? "in-stock" : "out-stock"
                        }">
                            ${inStock ? "In Stock" : "Out of Stock"}
                        </span>
                    </td>

                    <td>
                        <button
                            class="stock-btn"
                            data-id="${Number(item.id)}"
                            type="button"
                        >
                            ${inStock ? "Mark Out" : "Mark In"}
                        </button>
                    </td>
                </tr>
            `;

        }).join("");
    }

    // ==========================================
    // CREATE CATEGORY
    // ==========================================

    categoryForm.addEventListener("submit", async event => {

        event.preventDefault();

        const name = categoryName.value.trim();

        if (!name) {
            showMessage("Please enter category name.", "error");
            return;
        }

        categoryBtn.disabled = true;
        categoryBtnText.textContent = "Creating...";

        try {

            await ApiService.post(API.categories, {
                name: name
            });

            categoryForm.reset();

            await loadCategories();

            showMessage("Ingredient category created successfully!");

        } catch (error) {

            console.error("Create category error:", error);

            showMessage(
                error.message || "Unable to create category.",
                "error"
            );

        } finally {

            categoryBtn.disabled = false;
            categoryBtnText.textContent = "+ Create Category";
        }
    });

    // ==========================================
    // CREATE INGREDIENT
    // ==========================================

    ingredientForm.addEventListener("submit", async event => {

        event.preventDefault();

        const name = ingredientName.value.trim();

        const categoryId = ingredientCategory.value;

        if (!name) {
            showMessage("Please enter ingredient name.", "error");
            return;
        }

        if (!categoryId) {
            showMessage("Please select ingredient category.", "error");
            return;
        }

        ingredientBtn.disabled = true;
        ingredientBtnText.textContent = "Adding...";

        try {

            await ApiService.post(API.ingredients, {
                name: name,
                ingredientCategoryId: Number(categoryId)
            });

            ingredientForm.reset();

            await loadIngredients();

            showMessage("Ingredient added successfully!");

        } catch (error) {

            console.error("Create ingredient error:", error);

            showMessage(
                error.message || "Unable to add ingredient.",
                "error"
            );

        } finally {

            ingredientBtn.disabled = false;
            ingredientBtnText.textContent = "+ Add Ingredient";
        }
    });

    // ==========================================
    // UPDATE STOCK STATUS
    // ==========================================

    ingredientsTable.addEventListener("click", async event => {

        const button = event.target.closest(".stock-btn");

        if (!button) return;

        const id = button.dataset.id;

        if (!id) return;

        button.disabled = true;
        button.textContent = "Updating...";

        try {

            await ApiService.put(
                `${API.ingredients}/${id}/stock`,
                {}
            );

            await loadIngredients();

            showMessage("Ingredient stock updated successfully!");

        } catch (error) {

            console.error("Stock update error:", error);

            showMessage(
                error.message || "Unable to update stock.",
                "error"
            );

            button.disabled = false;
            button.textContent = "Try Again";
        }
    });

    // ==========================================
    // SEARCH
    // ==========================================

    searchInput.addEventListener("input", renderIngredients);

    // ==========================================
    // STOCK FILTER
    // ==========================================

    filterStock.addEventListener("change", renderIngredients);

    // ==========================================
    // REFRESH
    // ==========================================

    refreshBtn.addEventListener("click", async () => {

        refreshBtn.disabled = true;
        refreshBtn.textContent = "Refreshing...";

        await Promise.all([
            loadCategories(),
            loadIngredients()
        ]);

        refreshBtn.disabled = false;
        refreshBtn.textContent = "↻ Refresh";
    });

    // ==========================================
    // LOGOUT
    // ==========================================

    logoutBtn.addEventListener("click", () => {

        if (confirm("Are you sure you want to logout?")) {

            ApiService.clearToken();

            sessionStorage.removeItem("role");

            window.location.href = "../login.html";
        }
    });

    // ==========================================
    // INITIALIZE
    // ==========================================

    async function initializePage() {

        await loadCategories();
        await loadIngredients();
    }

    initializePage();

});
