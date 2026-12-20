
document.addEventListener("DOMContentLoaded", () => {
    const foodList = document.getElementById("foodList");
    const foodModal = document.getElementById("foodModal");
    const foodForm = document.getElementById("foodForm");
    const message = document.getElementById("message");

    let foods = [];
    let categories = [];

    const $ = id => document.getElementById(id);

    function showMessage(text, type = "ok") {
        message.textContent = text;
        message.className = type;
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function clearMessage() {
        message.textContent = "";
        message.className = "";
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function getCategoryId(food) {
        return food.foodCategory?.id ?? "";
    }

    function getCategoryName(food) {
        return food.foodCategory?.name ?? "Uncategorized";
    }

    async function loadCategories() {
        categories = await ApiService.get("/api/owner/food-categories");

        if (!Array.isArray(categories)) {
            throw new Error("Invalid categories response from backend.");
        }

        $("categoryFilter").innerHTML =
            '<option value="">All Categories</option>' +
            categories.map(c =>
                `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`
            ).join("");

        $("foodCategory").innerHTML =
            '<option value="">Select Category</option>' +
            categories.map(c =>
                `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`
            ).join("");
    }

    async function loadFoods() {
        foodList.innerHTML = '<div class="empty">Loading foods...</div>';

        try {
            const result = await ApiService.get("/api/owner/foods");

            foods = Array.isArray(result) ? result : [];
            renderFoods();

        } catch (error) {
            foodList.innerHTML = '<div class="empty">Unable to load foods.</div>';
            showMessage(error.message, "error");
        }
    }

    function renderFoods() {
        const search = $("searchInput").value.trim().toLowerCase();
        const categoryId = $("categoryFilter").value;
        const availability = $("availabilityFilter").value;

        const filtered = foods.filter(food => {
            const matchesSearch =
                (food.name || "").toLowerCase().includes(search);

            const matchesCategory =
                !categoryId || String(getCategoryId(food)) === categoryId;

            const matchesAvailability =
                availability === "" ||
                String(Boolean(food.available)) === availability;

            return matchesSearch && matchesCategory && matchesAvailability;
        });

        if (!filtered.length) {
            foodList.innerHTML =
                '<div class="empty">No food items found. Click Add Food to create one.</div>';
            return;
        }

        foodList.innerHTML = filtered.map(food => {
            const image = food.images?.find(url => typeof url === "string" && url.trim());

            const safeImage = image
                ? escapeHTML(image)
                : "";

            return `
                <article class="food-card">
                    <img
                        src="${safeImage || "https://placehold.co/600x400?text=Food"}"
                        alt="${escapeHTML(food.name)}"
                        onerror="this.onerror=null;this.src='https://placehold.co/600x400?text=Food';"
                    >
                    <div class="food-info">
                        <h3>${escapeHTML(food.name)}</h3>
                        <p>${escapeHTML(food.description || "No description")}</p>
                        <div class="price">₹${escapeHTML(food.price)}</div>
                        <p>Category: ${escapeHTML(getCategoryName(food))}</p>
                        <p>
                            ${food.vegetarian ? "🟢 Vegetarian" : "🔴 Non-Vegetarian"}
                            ${food.seasonal ? " · Seasonal" : ""}
                        </p>
                        <p class="status ${food.available ? "available" : "unavailable"}">
                            ${food.available ? "● Available" : "● Unavailable"}
                        </p>
                        <div class="actions">
                            <button class="secondary" data-action="edit" data-id="${food.id}">Edit</button>
                            <button class="${food.available ? "danger" : "success"}"
                                data-action="availability" data-id="${food.id}">
                                ${food.available ? "Make Unavailable" : "Make Available"}
                            </button>
                            <button class="danger" data-action="delete" data-id="${food.id}">Delete</button>
                        </div>
                    </div>
                </article>
            `;
        }).join("");
    }

    function openAddModal() {
        clearMessage();
        foodForm.reset();
        $("foodId").value = "";
        $("modalTitle").textContent = "Add Food";
        $("saveBtn").textContent = "Save Food";
        foodModal.style.display = "block";
    }

    function openEditModal(food) {
        clearMessage();
        foodForm.reset();

        $("foodId").value = food.id;
        $("foodName").value = food.name || "";
        $("foodDescription").value = food.description || "";
        $("foodPrice").value = food.price ?? "";
        $("foodCategory").value = getCategoryId(food);
        $("foodImages").value = food.images?.[0] || "";
        $("foodVegetarian").checked = Boolean(food.vegetarian);
        $("foodSeasonal").checked = Boolean(food.seasonal);

        $("modalTitle").textContent = "Edit Food";
        $("saveBtn").textContent = "Update Food";
        foodModal.style.display = "block";
    }

    function closeModal() {
        foodModal.style.display = "none";
    }

    $("addFoodBtn").addEventListener("click", openAddModal);
    $("cancelBtn").addEventListener("click", closeModal);

    foodModal.addEventListener("click", event => {
        if (event.target === foodModal) closeModal();
    });

    $("searchInput").addEventListener("input", renderFoods);
    $("categoryFilter").addEventListener("change", renderFoods);
    $("availabilityFilter").addEventListener("change", renderFoods);

    foodList.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;
        const food = foods.find(item => String(item.id) === id);

        if (!food) return;

        try {
            button.disabled = true;

            if (action === "edit") {
                openEditModal(food);
                return;
            }

            if (action === "delete") {
                if (!confirm(`Delete "${food.name}"?`)) return;

                await ApiService.delete(`/api/owner/foods/${id}`);
                showMessage("Food deleted successfully.");
                await loadFoods();
            }

            if (action === "availability") {
                await ApiService.patch(`/api/owner/foods/${id}/availability`);
                showMessage("Food availability updated.");
                await loadFoods();
            }

        } catch (error) {
            showMessage(error.message, "error");
        } finally {
            button.disabled = false;
        }
    });

    foodForm.addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const id = $("foodId").value;
        const imageUrl = $("foodImages").value.trim();

        const payload = {
            name: $("foodName").value.trim(),
            description: $("foodDescription").value.trim(),
            price: Number($("foodPrice").value),
            categoryId: Number($("foodCategory").value),
            images: imageUrl ? [imageUrl] : [],
            vegetarian: $("foodVegetarian").checked,
            seasonal: $("foodSeasonal").checked,
            ingredients: []
        };

        if (!payload.categoryId) {
            showMessage("Please select a food category.", "error");
            return;
        }

        if (!payload.name || !Number.isFinite(payload.price) || payload.price <= 0) {
            showMessage("Enter a valid food name and price.", "error");
            return;
        }

        $("saveBtn").disabled = true;

        try {
            if (id) {
                await ApiService.put(`/api/owner/foods/${id}`, payload);
                showMessage("Food updated successfully.");
            } else {
                await ApiService.post("/api/owner/foods", payload);
                showMessage("Food added successfully.");
            }

            closeModal();
            await loadFoods();

        } catch (error) {
            showMessage(error.message, "error");
        } finally {
            $("saveBtn").disabled = false;
        }
    });

    async function init() {
        try {
            if (!ApiService.getToken()) {
                throw new Error("Login session not found. Please login again.");
            }

            await loadCategories();
            await loadFoods();

        } catch (error) {
            foodList.innerHTML = '<div class="empty">Food menu could not be initialized.</div>';
            showMessage(error.message, "error");
        }
    }

    init();
});
