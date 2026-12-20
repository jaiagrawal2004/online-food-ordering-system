
/* =====================================================
   FOODIEHUB - OWNER ADD FOOD
   Backend: Spring Boot
   APIs:
   GET  /api/owner/restaurant
   GET  /api/owner/categories
   POST /api/owner/food
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("addFoodForm");
    const message = document.getElementById("message");

    const foodName = document.getElementById("foodName");
    const foodPrice = document.getElementById("foodPrice");
    const foodDescription = document.getElementById("foodDescription");
    const categorySelect = document.getElementById("categoryId");
    const foodImage = document.getElementById("foodImage");
    const imagePreview = document.getElementById("imagePreview");

    const vegetarian = document.getElementById("vegetarian");
    const seasonal = document.getElementById("seasonal");
    const ingredients = document.getElementById("ingredients");

    const submitBtn = document.getElementById("submitBtn");
    const submitText = document.getElementById("submitText");

    let ownerRestaurant = null;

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
        alert("Access denied. Restaurant owner only.");
        window.location.href = "../login.html";
        return;
    }

    // ==========================================
    // MESSAGE
    // ==========================================

    function showMessage(text, type = "error") {

        if (!message) {
            alert(text);
            return;
        }

        message.textContent = text;
        message.className = `message ${type}`;
        message.style.display = "block";

        message.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }

    function hideMessage() {

        if (!message) return;

        message.textContent = "";
        message.style.display = "none";
    }

    // ==========================================
    // LOAD OWNER RESTAURANT
    // ==========================================

    async function loadOwnerRestaurant() {

        try {

            ownerRestaurant = await ApiService.get(
                "/api/owner/restaurant"
            );

            if (!ownerRestaurant || !ownerRestaurant.id) {
                throw new Error(
                    "Your restaurant was not found."
                );
            }

            console.log(
                "Owner restaurant loaded:",
                ownerRestaurant
            );

        } catch (error) {

            console.error("Restaurant loading error:", error);

            showMessage(
                error.message || "Unable to load your restaurant."
            );

            if (submitBtn) {
                submitBtn.disabled = true;
            }

            throw error;
        }
    }

    // ==========================================
    // LOAD OWNER CATEGORIES
    // ==========================================

    async function loadCategories() {

        try {

            const categories = await ApiService.get(
                "/api/owner/categories"
            );

            categorySelect.innerHTML =
                '<option value="">Select Category</option>';

            if (!Array.isArray(categories) || categories.length === 0) {

                categorySelect.innerHTML =
                    '<option value="">No categories found</option>';

                showMessage(
                    "Please create a food category before adding food."
                );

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

            showMessage(
                error.message || "Unable to load categories."
            );

            throw error;
        }
    }

    // ==========================================
    // IMAGE PREVIEW
    // ==========================================

    if (foodImage && imagePreview) {

        foodImage.addEventListener("input", () => {

            const imageUrl = foodImage.value.trim();

            imagePreview.innerHTML = "";

            if (!imageUrl) return;

            try {

                const url = new URL(imageUrl);

                if (!["http:", "https:"].includes(url.protocol)) {
                    throw new Error("Invalid image URL");
                }

                const img = document.createElement("img");

                img.src = url.href;
                img.alt = "Food Preview";

                img.style.width = "100%";
                img.style.maxHeight = "220px";
                img.style.objectFit = "cover";
                img.style.borderRadius = "12px";

                img.onerror = () => {
                    imagePreview.innerHTML =
                        "<p>Image could not be loaded.</p>";
                };

                imagePreview.appendChild(img);

            } catch {
                imagePreview.innerHTML =
                    "<p>Please enter a valid HTTP/HTTPS image URL.</p>";
            }
        });
    }

    // ==========================================
    // FORM VALIDATION
    // ==========================================

    function validateForm() {

        if (!foodName.value.trim()) {
            throw new Error("Food name is required.");
        }

        if (!foodPrice.value.trim()) {
            throw new Error("Food price is required.");
        }

        const price = Number(foodPrice.value);

        if (!Number.isSafeInteger(price) || price <= 0) {
            throw new Error(
                "Enter a valid whole-number food price."
            );
        }

        if (!foodDescription.value.trim()) {
            throw new Error("Food description is required.");
        }

        if (!categorySelect.value) {
            throw new Error("Please select a food category.");
        }

        const imageUrl = foodImage.value.trim();

        if (imageUrl) {

            let parsedUrl;

            try {
                parsedUrl = new URL(imageUrl);
            } catch {
                throw new Error("Enter a valid image URL.");
            }

            if (!["http:", "https:"].includes(parsedUrl.protocol)) {
                throw new Error("Image URL must use HTTP or HTTPS.");
            }
        }

        return price;
    }

    // ==========================================
    // ADD FOOD
    // ==========================================

    if (form) {

        form.addEventListener("submit", async (event) => {

            event.preventDefault();
            hideMessage();

            try {

                if (!ownerRestaurant) {
                    throw new Error(
                        "Restaurant information is not available."
                    );
                }

                const price = validateForm();

                const imageUrl = foodImage.value.trim();

                // Ingredients are intentionally empty for now.
                // IngredientsItem requires an IngredientCategory
                // entity, not just a string name.

                const foodData = {

                    name: foodName.value.trim(),

                    description: foodDescription.value.trim(),

                    price: price,

                    categoryId: Number(categorySelect.value),

                    images: imageUrl ? [imageUrl] : [],

                    vegetarian: vegetarian.checked,

                    seasonal: seasonal.checked,

                    ingredients: []

                };

                submitBtn.disabled = true;

                if (submitText) {
                    submitText.textContent = "Adding Food...";
                }

                await ApiService.post(
                    "/api/owner/food",
                    foodData
                );

                showMessage(
                    "Food added successfully!",
                    "success"
                );

                form.reset();

                if (imagePreview) {
                    imagePreview.innerHTML = "";
                }

                console.log("Food created:", foodData);

            } catch (error) {

                console.error("Add food error:", error);

                showMessage(
                    error.message || "Unable to add food."
                );

            } finally {

                submitBtn.disabled = false;

                if (submitText) {
                    submitText.textContent = "Add Food";
                }
            }
        });
    }

    // ==========================================
    // INITIALIZE PAGE
    // ==========================================

    async function initializePage() {

        try {

            await loadOwnerRestaurant();

            await loadCategories();

        } catch (error) {

            console.error(
                "Add Food page initialization failed:",
                error
            );
        }
    }

    initializePage();

});
