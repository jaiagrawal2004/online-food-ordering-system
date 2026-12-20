
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("categoryForm");
    const categoryName = document.getElementById("categoryName");
    const submitBtn = document.getElementById("submitBtn");
    const btnText = document.getElementById("btnText");
    const message = document.getElementById("message");
    const logoutBtn = document.getElementById("logoutBtn");

    // Check API service
    if (typeof ApiService === "undefined") {
        showMessage("API service not found. Please check api.js.", "error");
        return;
    }

    // Authentication
    const token = ApiService.getToken();
    const role = sessionStorage.getItem("role");

    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (role !== "ROLE_ADMIN") {
        alert("Access denied! Admin only.");
        window.location.href = "../login.html";
        return;
    }

    // Show message
    function showMessage(text, type) {
        message.textContent = text;
        message.className = "message " + type;
    }

    // Create category
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const name = categoryName.value.trim();

        if (!name) {
            showMessage("Please enter category name.", "error");
            return;
        }

        submitBtn.disabled = true;
        btnText.textContent = "Creating...";

        message.className = "message";

        try {

            const response = await ApiService.post(
                "/api/admin/category",
                { name: name }
            );

            showMessage(
                response?.message || "Category created successfully!",
                "success"
            );

            form.reset();

        } catch (error) {

            console.error("Category creation error:", error);

            showMessage(
                error.message || "Unable to create category. Please try again.",
                "error"
            );

        } finally {

            submitBtn.disabled = false;
            btnText.textContent = "Create Category";

        }

    });

    // Logout
    logoutBtn.addEventListener("click", () => {
        ApiService.clearToken();
        sessionStorage.removeItem("role");
        window.location.href = "../login.html";
    });

});
