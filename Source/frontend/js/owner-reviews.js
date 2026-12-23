
/* ==========================================
   FOODIEHUB - OWNER REVIEWS
========================================== */

const API_BASE_URL = window.API_BASE_URL || "http://localhost:5454";

document.addEventListener("DOMContentLoaded", () => {

    const token = sessionStorage.getItem("token");

    const reviewsList = document.getElementById("reviewsList");
    const averageRating = document.getElementById("averageRating");
    const totalReviews = document.getElementById("totalReviews");
    const fiveStarReviews = document.getElementById("fiveStarReviews");
    const ratingScore = document.getElementById("ratingScore");
    const ratingDistribution = document.getElementById("ratingDistribution");

    const searchInput = document.getElementById("reviewSearch");
    const ratingFilter = document.getElementById("ratingFilter");
    const sortFilter = document.getElementById("sortFilter");

    const refreshBtn = document.getElementById("refreshBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const alertMessage = document.getElementById("alertMessage");

    let allReviews = [];

    if (!token) {
        alert("Please login first.");
        window.location.href = "../login.html";
        return;
    }

    // ALERT MESSAGE
    function showAlert(message, type = "error") {
        if (!alertMessage) return;

        alertMessage.textContent = message;
        alertMessage.className = `alert-message ${type}`;
        alertMessage.style.display = "block";

        setTimeout(() => {
            alertMessage.style.display = "none";
        }, 4000);
    }

    // LOAD REVIEWS
    async function loadReviews() {
        reviewsList.innerHTML = `
            <div class="loading-state">Loading customer reviews...</div>
        `;

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/owner/reviews`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            if (response.status === 401 || response.status === 403) {
                throw new Error("Session expired or access denied. Please login again.");
            }

            if (!response.ok) {
                throw new Error(`Server error: ${response.status}`);
            }

            const data = await response.json();

            allReviews = Array.isArray(data) ? data : [];

            updateStatistics();
            updateRatingDistribution();
            displayReviews();

        } catch (error) {
            console.error("Review loading error:", error);

            reviewsList.innerHTML = `
                <div class="empty-state">
                    <h3>Unable to load reviews</h3>
                    <p>${escapeHTML(error.message)}</p>
                </div>
            `;

            showAlert(error.message);
        }
    }

    // UPDATE STATISTICS
    function updateStatistics() {
        const total = allReviews.length;

        const average = total
            ? allReviews.reduce(
                (sum, review) => sum + Number(review.rating || 0), 0
            ) / total
            : 0;

        const fiveStars = allReviews.filter(
            review => Number(review.rating) >= 5
        ).length;

        averageRating.textContent = average.toFixed(1);
        totalReviews.textContent = total;
        fiveStarReviews.textContent = fiveStars;
        ratingScore.textContent = `${average.toFixed(1)} / 5`;

        const avatar = document.getElementById("ownerAvatar");

        if (avatar) {
            avatar.textContent = "O";
        }
    }

    // RATING DISTRIBUTION
    function updateRatingDistribution() {
        let html = "";

        for (let star = 5; star >= 1; star--) {

            const count = allReviews.filter(
                review => Math.round(Number(review.rating)) === star
            ).length;

            const percentage = allReviews.length
                ? (count / allReviews.length) * 100
                : 0;

            html += `
                <div class="rating-row">
                    <span>${star} ★</span>

                    <div class="rating-bar">
                        <div class="rating-bar-fill"
                             style="width:${percentage}%">
                        </div>
                    </div>

                    <span>${count}</span>
                </div>
            `;
        }

        ratingDistribution.innerHTML = html;
    }

    // DISPLAY REVIEWS
    function displayReviews() {

        const searchText = searchInput.value.trim().toLowerCase();
        const selectedRating = ratingFilter.value;
        const sortValue = sortFilter.value;

        let filteredReviews = allReviews.filter(review => {

            const name = review.customer?.fullName || "Customer";
            const message = review.message || "";
            const rating = Number(review.rating || 0);

            const matchesSearch =
                name.toLowerCase().includes(searchText) ||
                message.toLowerCase().includes(searchText);

            const matchesRating =
                selectedRating === "all" ||
                rating === Number(selectedRating);

            return matchesSearch && matchesRating;
        });

        // SORT REVIEWS
        if (sortValue === "newest") {
            filteredReviews.sort(
                (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            );
        }

        if (sortValue === "oldest") {
            filteredReviews.sort(
                (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
            );
        }

        if (sortValue === "highest") {
            filteredReviews.sort(
                (a, b) => Number(b.rating) - Number(a.rating)
            );
        }

        if (sortValue === "lowest") {
            filteredReviews.sort(
                (a, b) => Number(a.rating) - Number(b.rating)
            );
        }

        // EMPTY STATE
        if (filteredReviews.length === 0) {
            reviewsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💬</div>
                    <h3>No Reviews Found</h3>
                    <p>No reviews match your search or filter.</p>
                </div>
            `;
            return;
        }

        // REVIEW CARDS
        reviewsList.innerHTML = filteredReviews.map(review => {

            const name = review.customer?.fullName || "Customer";
            const message = review.message || "No review message.";

            const rating = Math.max(
                0,
                Math.min(5, Math.round(Number(review.rating) || 0))
            );

            const date = formatDate(review.createdAt);

            return `
                <article class="review-card">

                    <div class="review-card-header">

                        <div class="review-customer">

                            <div class="customer-avatar">
                                ${escapeHTML(name.charAt(0).toUpperCase())}
                            </div>

                            <div>
                                <h3>${escapeHTML(name)}</h3>
                                <span class="review-date">
                                    ${escapeHTML(date)}
                                </span>
                            </div>

                        </div>

                        <div class="review-stars">
                            ${"★".repeat(rating)}${"☆".repeat(5 - rating)}
                            <span>${rating}/5</span>
                        </div>

                    </div>

                    <p class="review-message">
                        ${escapeHTML(message)}
                    </p>

                </article>
            `;
        }).join("");
    }

    // FORMAT DATE
    function formatDate(value) {
        if (!value) return "Date unavailable";

        const date = new Date(value);

        if (isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    // HTML SECURITY
    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // SEARCH
    searchInput.addEventListener("input", displayReviews);

    // FILTER
    ratingFilter.addEventListener("change", displayReviews);

    // SORT
    sortFilter.addEventListener("change", displayReviews);

    // REFRESH
    refreshBtn.addEventListener("click", loadReviews);

    // LOGOUT
    logoutBtn.addEventListener("click", () => {
        sessionStorage.clear();
        window.location.href = "../login.html";
    });

    // INITIAL LOAD
    loadReviews();

});
