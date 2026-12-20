
document.addEventListener("DOMContentLoaded", () => {

    // ==============================
    // DOM ELEMENTS
    // ==============================

    const tableBody = document.getElementById("restaurantsTableBody");

    const totalRestaurants = document.getElementById("totalRestaurants");
    const activeRestaurants = document.getElementById("activeRestaurants");
    const otherRestaurants = document.getElementById("otherRestaurants");

    const searchInput = document.getElementById("searchRestaurant");
    const statusFilter = document.getElementById("statusFilter");

    const refreshBtn = document.getElementById("refreshBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    const modal = document.getElementById("restaurantModal");
    const details = document.getElementById("restaurantDetails");
    const closeModalBtn = document.getElementById("closeModalBtn");

    let allRestaurants = [];

    // ==============================
    // SAFE HTML
    // ==============================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // ==============================
    // RESPONSE ARRAY
    // ==============================

    function getArray(response) {

        if (Array.isArray(response)) return response;

        if (Array.isArray(response?.data)) return response.data;

        if (Array.isArray(response?.content)) return response.content;

        if (Array.isArray(response?.restaurants)) return response.restaurants;

        return [];
    }

    // ==============================
    // RESTAURANT STATUS
    // ==============================

    function getStatus(restaurant) {

        return restaurant?.open === true
            ? "ACTIVE"
            : "INACTIVE";
    }

    function getStatusClass(status) {

        const classes = {
            ACTIVE: "status-active",
            INACTIVE: "status-inactive"
        };

        return classes[status] || "status-default";
    }

    // ==============================
    // OWNER DETAILS
    // ==============================

    function getOwner(restaurant) {

        const owner = restaurant?.owner;

        if (typeof owner === "string") {
            return owner;
        }

        return owner?.fullName ||
            owner?.name ||
            owner?.email ||
            "—";
    }

    function getOwnerEmail(restaurant) {

        return restaurant?.owner?.email || "—";
    }

    // ==============================
    // ADDRESS DETAILS
    // ==============================

    function getAddress(restaurant) {

        const address = restaurant?.address;

        if (typeof address === "string") {
            return address;
        }

        if (!address) return "—";

        return [
            address.streetAddress,
            address.city,
            address.state,
            address.pincode
        ].filter(Boolean).join(", ") || "—";
    }

    // ==============================
    // STATISTICS
    // ==============================

    function updateStats(restaurants) {

        totalRestaurants.textContent = restaurants.length;

        activeRestaurants.textContent =
            restaurants.filter(r => getStatus(r) === "ACTIVE").length;

        otherRestaurants.textContent =
            restaurants.filter(r => getStatus(r) === "INACTIVE").length;
    }

    // ==============================
    // RENDER RESTAURANTS
    // ==============================

    function renderRestaurants(restaurants) {

        if (!restaurants.length) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-message">
                        No restaurants found.
                    </td>
                </tr>
            `;

            return;
        }

        tableBody.innerHTML = restaurants.map(restaurant => {

            const status = getStatus(restaurant);

            return `
                <tr>

                    <td>
                        #${escapeHTML(restaurant.id ?? "—")}
                    </td>

                    <td>
                        <span class="restaurant-name">
                            ${escapeHTML(
                                restaurant.name || "Unnamed Restaurant"
                            )}
                        </span>

                        <span class="restaurant-subtitle">
                            ${escapeHTML(getOwnerEmail(restaurant))}
                        </span>
                    </td>

                    <td>
                        ${escapeHTML(getAddress(restaurant))}
                    </td>

                    <td>
                        ${escapeHTML(getOwner(restaurant))}
                    </td>

                    <td>
                        <span class="status-badge ${getStatusClass(status)}">
                            ${escapeHTML(status)}
                        </span>
                    </td>

                    <td>
                        <button
                            type="button"
                            class="view-btn"
                            data-view-id="${escapeHTML(restaurant.id)}">
                            View Details
                        </button>
                    </td>

                </tr>
            `;

        }).join("");
    }

    // ==============================
    // SEARCH AND FILTER
    // ==============================

    function applyFilters() {

        const search = searchInput.value.trim().toLowerCase();

        const selectedStatus = statusFilter.value.toUpperCase();

        const filtered = allRestaurants.filter(restaurant => {

            const searchable = [

                restaurant.id,
                restaurant.name,
                getOwner(restaurant),
                getOwnerEmail(restaurant),
                getAddress(restaurant),
                restaurant.cuisineType,
                restaurant.description

            ].join(" ").toLowerCase();

            const matchesSearch =
                !search || searchable.includes(search);

            const matchesStatus =
                !selectedStatus ||
                selectedStatus === "ALL" ||
                getStatus(restaurant) === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        renderRestaurants(filtered);
    }

    // ==============================
    // RESTAURANT DETAILS MODAL
    // ==============================

    function showDetails(restaurant) {

        const contact = restaurant.contactInformation || {};

        details.innerHTML = `

            <div class="details-grid">

                <div class="detail-box">
                    <small>Restaurant ID</small>
                    <strong>
                        #${escapeHTML(restaurant.id ?? "—")}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Restaurant Name</small>
                    <strong>
                        ${escapeHTML(restaurant.name || "—")}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Owner Name</small>
                    <strong>
                        ${escapeHTML(getOwner(restaurant))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Owner Email</small>
                    <strong>
                        ${escapeHTML(getOwnerEmail(restaurant))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Address</small>
                    <strong>
                        ${escapeHTML(getAddress(restaurant))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Status</small>
                    <strong>
                        ${escapeHTML(getStatus(restaurant))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Phone</small>
                    <strong>
                        ${escapeHTML(
                            contact.mobile ||
                            contact.phone ||
                            "—"
                        )}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Cuisine Type</small>
                    <strong>
                        ${escapeHTML(restaurant.cuisineType || "—")}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Opening Hours</small>
                    <strong>
                        ${escapeHTML(restaurant.openingHours || "—")}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Registration Date</small>
                    <strong>
                        ${escapeHTML(restaurant.registrationDate || "—")}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Rating</small>
                    <strong>
                        ${escapeHTML(restaurant.numRating ?? 0)}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Description</small>
                    <strong>
                        ${escapeHTML(restaurant.description || "—")}
                    </strong>
                </div>

            </div>
        `;

        modal.classList.remove("hidden");
    }

    function closeModal() {

        modal.classList.add("hidden");
    }

    // ==============================
    // LOAD RESTAURANTS
    // ==============================

    async function loadRestaurants() {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    Loading restaurants...
                </td>
            </tr>
        `;

        refreshBtn.disabled = true;
        refreshBtn.textContent = "Loading...";

        try {

            if (
                typeof ApiService === "undefined" ||
                typeof ApiService.get !== "function"
            ) {
                throw new Error(
                    "ApiService is not available. Check api.js."
                );
            }

            const response = await ApiService.get("/api/restaurants");

            allRestaurants = getArray(response);

            console.log("Restaurants loaded:", allRestaurants);

            updateStats(allRestaurants);

            applyFilters();

        } catch (error) {

            console.error("Restaurant loading error:", error);

            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-message">
                        Could not load restaurants.
                        <br><br>
                        ${escapeHTML(error.message || "Unknown error")}
                    </td>
                </tr>
            `;

            allRestaurants = [];

            updateStats([]);

        } finally {

            refreshBtn.disabled = false;
            refreshBtn.textContent = "↻ Refresh";
        }
    }

    // ==============================
    // EVENT LISTENERS
    // ==============================

    searchInput.addEventListener("input", applyFilters);

    statusFilter.addEventListener("change", applyFilters);

    refreshBtn.addEventListener("click", loadRestaurants);

    tableBody.addEventListener("click", event => {

        const button = event.target.closest("[data-view-id]");

        if (!button) return;

        const restaurant = allRestaurants.find(item =>
            String(item.id) === button.dataset.viewId
        );

        if (restaurant) {
            showDetails(restaurant);
        }
    });

    closeModalBtn.addEventListener("click", closeModal);

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closeModal();
        }
    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeModal();
        }
    });

    // ==============================
    // LOGOUT
    // ==============================

    logoutBtn.addEventListener("click", event => {

        event.preventDefault();

        if (typeof ApiService !== "undefined") {
            ApiService.clearToken();
        }

        sessionStorage.removeItem("role");

        window.location.href = "../login.html";
    });

    // ==============================
    // INITIAL LOAD
    // ==============================

    loadRestaurants();

});
