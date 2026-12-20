
document.addEventListener("DOMContentLoaded", () => {

    const API_BASE_URL = "http://localhost:8080";

    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    const tableBody = document.getElementById("reviewsTableBody");
    const loading = document.getElementById("loading");
    const emptyState = document.getElementById("emptyState");
    const message = document.getElementById("message");

    const searchInput = document.getElementById("searchInput");
    const ratingFilter = document.getElementById("ratingFilter");

    const totalReviews = document.getElementById("totalReviews");
    const averageRating = document.getElementById("averageRating");
    const fiveStarReviews = document.getElementById("fiveStarReviews");
    const lowReviews = document.getElementById("lowReviews");
    const reviewCount = document.getElementById("reviewCount");

    let allReviews = [];

    // ==========================================
    // AUTHENTICATION
    // ==========================================

    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (role !== "ROLE_ADMIN") {
        alert("Access denied. Admin only.");
        window.location.href = "../login.html";
        return;
    }

    // ==========================================
    // API REQUEST
    // ==========================================

    async function apiRequest(endpoint, options = {}) {

        const response = await fetch(API_BASE_URL + endpoint, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token,
                ...(options.headers || {})
            }
        });

        if (response.status === 401) {
            sessionStorage.clear();
            window.location.href = "../login.html";
            throw new Error("Session expired. Please login again.");
        }

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || "Something went wrong.");
        }

        if (response.status === 204) {
            return null;
        }

        const contentType = response.headers.get("content-type") || "";

        if (contentType.includes("application/json")) {
            return response.json();
        }

        return response.text();
    }

    // ==========================================
    // LOAD REVIEWS
    // ==========================================

    async function loadReviews() {

        loading.style.display = "block";
        tableBody.innerHTML = "";
        emptyState.style.display = "none";
        message.style.display = "none";

        try {
            const data = await apiRequest("/api/admin/reviews");

            allReviews = Array.isArray(data) ? data : [];

            updateStatistics();
            renderReviews();

        } catch (error) {
            showMessage(error.message, "error");
            emptyState.style.display = "block";
            emptyState.querySelector("h3").textContent = "Unable to Load Reviews";
            emptyState.querySelector("p").textContent =
                "Please check your backend and try again.";
        } finally {
            loading.style.display = "none";
        }
    }

    // ==========================================
    // STATISTICS
    // ==========================================

    function updateStatistics() {

        const total = allReviews.length;

        const average = total
            ? allReviews.reduce((sum, review) =>
                sum + Number(review.rating || 0), 0) / total
            : 0;

        const fiveStars = allReviews.filter(review =>
            Number(review.rating) === 5
        ).length;

        const lowRatings = allReviews.filter(review =>
            Number(review.rating) <= 2
        ).length;

        totalReviews.textContent = total;
        averageRating.textContent = average.toFixed(1);
        fiveStarReviews.textContent = fiveStars;
        lowReviews.textContent = lowRatings;
    }

    // ==========================================
    // RENDER REVIEWS
    // ==========================================

    function renderReviews() {

        const search = searchInput.value.toLowerCase().trim();
        const selectedRating = ratingFilter.value;

        const filteredReviews = allReviews.filter(review => {

            const customer = (review.customerName || "").toLowerCase();
            const email = (review.customerEmail || "").toLowerCase();
            const restaurant = (review.restaurantName || "").toLowerCase();
            const reviewText = (review.message || "").toLowerCase();

            const matchesSearch =
                customer.includes(search) ||
                email.includes(search) ||
                restaurant.includes(search) ||
                reviewText.includes(search);

            const matchesRating =
                selectedRating === "all" ||
                Number(review.rating) === Number(selectedRating);

            return matchesSearch && matchesRating;
        });

        tableBody.innerHTML = "";

        reviewCount.textContent =
            filteredReviews.length + " Reviews";

        if (filteredReviews.length === 0) {
            emptyState.style.display = "block";
            return;
        }

        emptyState.style.display = "none";

        filteredReviews.forEach(review => {

            const row = document.createElement("tr");

            const rating = Number(review.rating) || 0;

            const stars =
                "★".repeat(Math.max(0, Math.min(5, Math.round(rating)))) +
                "☆".repeat(5 - Math.max(0, Math.min(5, Math.round(rating))));

            row.innerHTML = `
                <td>
                    <div class="customer-name">
                        ${escapeHTML(review.customerName || "Unknown")}
                    </div>
                    <div class="customer-email">
                        ${escapeHTML(review.customerEmail || "")}
                    </div>
                </td>

                <td>
                    <div class="restaurant-name">
                        ${escapeHTML(review.restaurantName || "Unknown")}
                    </div>
                </td>

                <td>
                    <div class="review-message">
                        ${escapeHTML(review.message || "No message")}
                    </div>
                </td>

                <td>
                    <span class="rating-stars">${stars}</span>
                    <span class="rating-number">${rating.toFixed(1)}</span>
                </td>

                <td>
                    <span class="review-date">
                        ${formatDate(review.createdAt)}
                    </span>
                </td>

                <td>
                    <button class="delete-btn" data-id="${Number(review.id)}">
                        Delete
                    </button>
                </td>
            `;

            tableBody.appendChild(row);
        });
    }

    // ==========================================
    // DELETE REVIEW
    // ==========================================

    tableBody.addEventListener("click", async (event) => {

        const button = event.target.closest(".delete-btn");

        if (!button) return;

        const reviewId = button.dataset.id;

        const confirmed = confirm(
            "Are you sure you want to delete this review?"
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = "Deleting...";

        try {

            await apiRequest(`/api/delete/${reviewId}`, {
                method: "DELETE"
            });

            allReviews = allReviews.filter(review =>
                String(review.id) !== String(reviewId)
            );

            updateStatistics();
            renderReviews();

            showMessage("Review deleted successfully.", "success");

        } catch (error) {

            button.disabled = false;
            button.textContent = "Delete";

            showMessage(error.message, "error");
        }
    });

    // ==========================================
    // SEARCH AND FILTER
    // ==========================================

    searchInput.addEventListener("input", renderReviews);
    ratingFilter.addEventListener("change", renderReviews);

    // ==========================================
    // REFRESH
    // ==========================================

    document.getElementById("refreshBtn")
        .addEventListener("click", loadReviews);

    // ==========================================
    // LOGOUT
    // ==========================================

    document.getElementById("logoutBtn")
        .addEventListener("click", () => {

            const confirmed = confirm("Do you want to logout?");

            if (confirmed) {
                sessionStorage.clear();
                window.location.href = "../login.html";
            }
        });

    // ==========================================
    // HELPER FUNCTIONS
    // ==========================================

    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function formatDate(dateValue) {

        if (!dateValue) return "N/A";

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) return "N/A";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function showMessage(text, type) {

        message.textContent = text;
        message.className = "message " + type;
        message.style.display = "block";
    }

    // ==========================================
    // INITIAL LOAD
    // ==========================================

    loadReviews();

});
