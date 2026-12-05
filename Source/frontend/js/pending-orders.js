
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // DOM ELEMENTS
    // ==========================================

    const ordersTableBody =
        document.getElementById("ordersTableBody");

    const totalPendingOrders =
        document.getElementById("totalPendingOrders");

    const pendingOrderValue =
        document.getElementById("pendingOrderValue");

    const searchInput =
        document.getElementById("searchOrder");

    const refreshBtn =
        document.getElementById("refreshBtn");

    const logoutBtn =
        document.getElementById("logoutBtn");

    const orderModal =
        document.getElementById("orderModal");

    const orderDetails =
        document.getElementById("orderDetails");

    const closeModalBtn =
        document.getElementById("closeModalBtn");

    let allPendingOrders = [];

    // ==========================================
    // HELPER FUNCTIONS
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

    function formatCurrency(value) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(value ?? 0));
    }

    function formatDate(value) {
        if (!value) return "Date not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Date not available";
        }

        return date.toLocaleString("en-IN");
    }

    function getOrderArray(response) {

        if (Array.isArray(response)) {
            return response;
        }

        if (Array.isArray(response?.data)) {
            return response.data;
        }

        if (Array.isArray(response?.content)) {
            return response.content;
        }

        if (Array.isArray(response?.data?.content)) {
            return response.data.content;
        }

        return [];
    }

    function getOrderStatus(order) {
        return String(order?.orderStatus || "")
            .toUpperCase();
    }

    function getCustomerName(order) {
        return order?.customer?.fullName ||
            order?.customer?.name ||
            order?.customer?.email ||
            "Customer";
    }

    function getCustomerPhone(order) {
        return order?.customer?.mobile ||
            order?.customer?.phone ||
            order?.deliveryAddress?.mobile ||
            order?.deliveryAddress?.phone ||
            "Not available";
    }

    function getAddress(order) {
        const address = order?.deliveryAddress;

        if (!address) {
            return "Address not available";
        }

        return [
            address.streetAddress,
            address.city,
            address.state,
            address.pinCode,
            address.country
        ].filter(Boolean).join(", ") ||
            "Address not available";
    }

    function getItems(order) {
        return Array.isArray(order?.items)
            ? order.items
            : [];
    }

    function getItemName(item) {
        return item?.food?.name ||
            item?.menuItem?.name ||
            item?.foodName ||
            "Food item";
    }

    function getItemPrice(item) {

        if (item?.totalPrice != null) {
            return Number(item.totalPrice);
        }

        return Number(item?.food?.price || 0) *
            Number(item?.quantity || 1);
    }

    function getItemCount(order) {

        if (order?.totalItem != null) {
            return Number(order.totalItem);
        }

        return getItems(order).reduce((total, item) => {
            return total + Number(item?.quantity || 1);
        }, 0);
    }

    function getOrderAmount(order) {
        return Number(
            order?.totalAmount ??
            order?.totalPrice ??
            0
        );
    }

    // ==========================================
    // STATISTICS
    // ==========================================

    function updateStatistics(orders) {

        totalPendingOrders.textContent = orders.length;

        const totalValue = orders.reduce((sum, order) => {
            return sum + getOrderAmount(order);
        }, 0);

        pendingOrderValue.textContent =
            formatCurrency(totalValue);
    }

    // ==========================================
    // RENDER ORDERS
    // ==========================================

    function renderOrders(orders) {

        if (!orders.length) {
            ordersTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-message">
                        No pending orders found.
                    </td>
                </tr>
            `;
            return;
        }

        ordersTableBody.innerHTML = orders.map(order => {

            const status = getOrderStatus(order);

            return `
                <tr>

                    <td class="order-id">
                        #${escapeHTML(order.id ?? "—")}
                    </td>

                    <td class="customer-name">
                        ${escapeHTML(getCustomerName(order))}
                    </td>

                    <td>
                        ${escapeHTML(formatDate(order.createdAt))}
                    </td>

                    <td>
                        ${escapeHTML(getItemCount(order))}
                    </td>

                    <td class="amount">
                        ${escapeHTML(formatCurrency(getOrderAmount(order)))}
                    </td>

                    <td>
                        <span class="status-badge">
                            ${escapeHTML(status)}
                        </span>
                    </td>

                    <td>
                        <button
                            class="view-btn"
                            data-order-id="${escapeHTML(order.id)}">
                            View Details
                        </button>
                    </td>

                </tr>
            `;

        }).join("");
    }

    // ==========================================
    // SEARCH
    // ==========================================

    function applySearch() {

        const searchText =
            searchInput.value.trim().toLowerCase();

        const filteredOrders = allPendingOrders.filter(order => {

            const orderId =
                String(order.id ?? "").toLowerCase();

            const customer =
                getCustomerName(order).toLowerCase();

            const phone =
                getCustomerPhone(order).toLowerCase();

            return orderId.includes(searchText) ||
                customer.includes(searchText) ||
                phone.includes(searchText);
        });

        renderOrders(filteredOrders);
    }

    // ==========================================
    // ORDER DETAILS
    // ==========================================

    function showOrderDetails(order) {

        const customer = order?.customer || {};
        const items = getItems(order);

        const itemsHTML = items.length

            ? items.map(item => `
                <div class="detail-item">

                    <span>
                        ${escapeHTML(getItemName(item))}
                        × ${escapeHTML(item.quantity ?? 1)}
                    </span>

                    <strong>
                        ${escapeHTML(formatCurrency(getItemPrice(item)))}
                    </strong>

                </div>
            `).join("")

            : `
                <p class="empty-message">
                    No item details available.
                </p>
            `;

        orderDetails.innerHTML = `

            <div class="detail-grid">

                <div class="detail-box">
                    <small>Order ID</small>
                    <strong>#${escapeHTML(order.id)}</strong>
                </div>

                <div class="detail-box">
                    <small>Order Date</small>
                    <strong>
                        ${escapeHTML(formatDate(order.createdAt))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Customer Name</small>
                    <strong>
                        ${escapeHTML(getCustomerName(order))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Customer Email</small>
                    <strong>
                        ${escapeHTML(customer.email || "Not available")}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Customer Phone</small>
                    <strong>
                        ${escapeHTML(getCustomerPhone(order))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Order Status</small>
                    <strong>
                        ${escapeHTML(getOrderStatus(order))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Delivery Address</small>
                    <strong>
                        ${escapeHTML(getAddress(order))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Total Items</small>
                    <strong>
                        ${escapeHTML(getItemCount(order))}
                    </strong>
                </div>

            </div>

            <h3 class="detail-heading">
                Ordered Items
            </h3>

            ${itemsHTML}

            <div class="detail-total">
                <span>Total Amount</span>
                <span>
                    ${escapeHTML(formatCurrency(getOrderAmount(order)))}
                </span>
            </div>
        `;

        orderModal.classList.remove("hidden");
    }

    // ==========================================
    // LOAD PENDING ORDERS
    // ==========================================

    async function loadPendingOrders() {

        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-message">
                    Loading pending orders...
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

            const response =
                await ApiService.get("/api/admin/orders");

            const orders = getOrderArray(response);

            // PENDING and PLACED orders
            allPendingOrders = orders.filter(order =>
                ["PENDING", "PLACED"].includes(
                    getOrderStatus(order)
                )
            );

            // Newest orders first
            allPendingOrders.sort((a, b) => {
                return new Date(b.createdAt || 0) -
                    new Date(a.createdAt || 0);
            });

            updateStatistics(allPendingOrders);
            applySearch();

        } catch (error) {

            console.error(
                "Pending orders loading error:",
                error
            );

            ordersTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-message">
                        Unable to load pending orders.
                        <br><br>
                        ${escapeHTML(error.message || "Please try again.")}
                    </td>
                </tr>
            `;

            updateStatistics([]);

        } finally {

            refreshBtn.disabled = false;
            refreshBtn.textContent = "Refresh Orders";
        }
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    searchInput.addEventListener("input", applySearch);

    refreshBtn.addEventListener(
        "click",
        loadPendingOrders
    );

    // View order details
    ordersTableBody.addEventListener("click", event => {

        const button = event.target.closest("[data-order-id]");

        if (!button) return;

        const order = allPendingOrders.find(item =>
            String(item.id) === button.dataset.orderId
        );

        if (order) {
            showOrderDetails(order);
        }
    });

    // Close modal
    closeModalBtn.addEventListener("click", () => {
        orderModal.classList.add("hidden");
    });

    orderModal.addEventListener("click", event => {

        if (event.target === orderModal) {
            orderModal.classList.add("hidden");
        }
    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            orderModal.classList.add("hidden");
        }
    });

    // Logout
    logoutBtn.addEventListener("click", () => {

        ApiService.clearToken();

        window.location.href = "../login.html";
    });

    // ==========================================
    // INITIAL LOAD
    // ==========================================

    loadPendingOrders();

});
