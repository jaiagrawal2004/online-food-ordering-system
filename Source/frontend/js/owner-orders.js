
document.addEventListener("DOMContentLoaded", () => {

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
        alert("Access denied! Restaurant Owner only.");
        window.location.href = "../login.html";
        return;
    }

    // ==========================================
    // HTML ELEMENTS - MATCHED WITH orders.html
    // ==========================================

    const orderContainer = document.getElementById("orderContainer");
    const refreshBtn = document.getElementById("refreshBtn");
    const message = document.getElementById("message");

    const totalOrders = document.getElementById("totalOrders");
    const newOrders = document.getElementById("newOrders");
    const preparingOrders = document.getElementById("preparingOrders");
    const readyOrders = document.getElementById("readyOrders");

    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");

    const loading = document.getElementById("loading");
    const emptyState = document.getElementById("emptyState");

    if (!orderContainer || !refreshBtn) {
        console.error("Required HTML elements not found.");
        return;
    }

    let allOrders = [];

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

    function getStatus(order) {
        return String(order.orderStatus || "PLACED").toUpperCase();
    }

    function getAmount(order) {
        return Number(
            order.totalAmount ??
            order.totalPrice ??
            order.payment?.totalAmount ??
            0
        );
    }

    function formatMoney(amount) {
        return "₹" + Number(amount || 0).toFixed(2);
    }

    function formatDate(value) {
        if (!value) return "Date unavailable";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString("en-IN");
    }

    function getCustomerName(customer) {
        return (
            customer?.fullName ||
            customer?.name ||
            customer?.email ||
            "Customer"
        );
    }

    function getAddress(order) {
        const address = order.deliveryAddress || {};

        return [
            address.streetAddress,
            address.city,
            address.state,
            address.postalCode,
            address.country
        ].filter(Boolean).join(", ") || "Address unavailable";
    }

    function getTotalItems(order) {
        if (order.totalItem != null) {
            return Number(order.totalItem);
        }

        return (order.items || []).reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );
    }

    function getOrdersArray(response) {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.content)) return response.content;
        if (Array.isArray(response?.orders)) return response.orders;
        if (Array.isArray(response?.data)) return response.data;

        return [];
    }

    function showMessage(text, type = "success") {
        if (!message) return;

        message.textContent = text;
        message.className = `message ${type}`;
        message.hidden = false;

        setTimeout(() => {
            message.hidden = true;
        }, 4000);
    }

    // ==========================================
    // STATISTICS
    // ==========================================

    function updateStatistics() {

        if (totalOrders) {
            totalOrders.textContent = allOrders.length;
        }

        if (newOrders) {
            newOrders.textContent = allOrders.filter(order =>
                ["PLACED", "PENDING"].includes(getStatus(order))
            ).length;
        }

        if (preparingOrders) {
            preparingOrders.textContent = allOrders.filter(order =>
                getStatus(order) === "PREPARING"
            ).length;
        }

        if (readyOrders) {
            readyOrders.textContent = allOrders.filter(order =>
                getStatus(order) === "READY_FOR_PICKUP"
            ).length;
        }
    }

    // ==========================================
    // LOAD ORDERS
    // ==========================================

    async function loadOrders() {

        loading.hidden = false;
        emptyState.hidden = true;
        orderContainer.innerHTML = "";

        refreshBtn.disabled = true;
        refreshBtn.textContent = "Loading...";

        try {

            const response = await ApiService.get("/api/owner/orders");

            allOrders = getOrdersArray(response);

            updateStatistics();
            applyFilters();

        } catch (error) {

            console.error("Owner orders error:", error);

            allOrders = [];
            updateStatistics();

            orderContainer.innerHTML = `
                <div class="empty-orders">
                    <h3>Unable to load orders</h3>
                    <p>${escapeHTML(error.message || "Please try again.")}</p>
                    <button type="button" id="retryOrdersBtn">
                        Try Again
                    </button>
                </div>
            `;

        } finally {

            loading.hidden = true;
            refreshBtn.disabled = false;
            refreshBtn.textContent = "↻ Refresh Orders";
        }
    }

    // ==========================================
    // SEARCH AND FILTER
    // ==========================================

    function applyFilters() {

        const searchText = (searchInput?.value || "")
            .trim()
            .toLowerCase();

        const selectedStatus = statusFilter?.value || "";

        const filteredOrders = allOrders.filter(order => {

            const customer = order.customer || {};

            const orderId = String(order.id ?? "").toLowerCase();

            const customerName = getCustomerName(customer).toLowerCase();

            const customerEmail = String(
                customer.email || ""
            ).toLowerCase();

            const matchesSearch =
                !searchText ||
                orderId.includes(searchText) ||
                customerName.includes(searchText) ||
                customerEmail.includes(searchText);

            const matchesStatus =
                !selectedStatus ||
                getStatus(order) === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        renderOrders(filteredOrders);
    }

    // ==========================================
    // RENDER ORDERS
    // ==========================================

    function renderOrders(orders) {

        orderContainer.innerHTML = "";

        if (!orders.length) {
            emptyState.hidden = false;
            return;
        }

        emptyState.hidden = true;

        orders.forEach(order => {

            const items = Array.isArray(order.items)
                ? order.items
                : [];

            const customer = order.customer || {};
            const payment = order.payment || {};
            const address = order.deliveryAddress || {};

            const status = getStatus(order);

            const itemHTML = items.map(item => {

                const foodName =
                    item.food?.name ||
                    item.foodName ||
                    "Food Item";

                const quantity = Number(item.quantity || 0);

                const itemPrice = Number(
                    item.totalPrice ??
                    (Number(item.price || 0) * quantity)
                );

                return `
                    <div class="owner-order-item">
                        <span>
                            ${escapeHTML(foodName)} × ${quantity}
                        </span>
                        <strong>${formatMoney(itemPrice)}</strong>
                    </div>
                `;

            }).join("");

            const card = document.createElement("div");

            card.className = "owner-order-card";
            card.dataset.orderId = order.id;

            card.innerHTML = `

                <div class="owner-order-header">

                    <div>
                        <h3>Order #${escapeHTML(order.id)}</h3>
                        <small>${escapeHTML(formatDate(order.createdAt))}</small>
                    </div>

                    <span class="order-status ${getStatusClass(status)}">
                        ${escapeHTML(status.replaceAll("_", " "))}
                    </span>

                </div>

                <div class="owner-customer-details">
                    <h4>Customer Details</h4>

                    <p>
                        <strong>Name:</strong>
                        ${escapeHTML(getCustomerName(customer))}
                    </p>

                    <p>
                        <strong>Email:</strong>
                        ${escapeHTML(customer.email || "Not available")}
                    </p>
                </div>

                <div class="owner-order-items">
                    <h4>Ordered Items</h4>
                    ${itemHTML || "<p>Order items unavailable</p>"}
                </div>

                <div class="owner-payment-details">

                    <p>
                        Payment Method:
                        <strong>
                            ${escapeHTML(payment.paymentMethod || "N/A")}
                        </strong>
                    </p>

                    <p>
                        Payment Status:
                        <strong>
                            ${escapeHTML(payment.paymentStatus || "N/A")}
                        </strong>
                    </p>

                    <p>
                        Total Items:
                        <strong>${getTotalItems(order)}</strong>
                    </p>

                </div>

                <div class="owner-delivery-address">
                    <h4>📍 Delivery Address</h4>

                    <p>
                        <strong>
                            ${escapeHTML(address.fullName || "")}
                        </strong>
                    </p>

                    <p>${escapeHTML(getAddress(order))}</p>
                </div>

                <div class="owner-order-footer">

                    <h3>Total: ${formatMoney(getAmount(order))}</h3>

                    ${getActionButtons(order.id, status)}

                </div>
            `;

            orderContainer.appendChild(card);
        });
    }

    // ==========================================
    // ORDER ACTION BUTTONS
    // ==========================================

    function getActionButtons(orderId, status) {

        const safeId = escapeHTML(orderId);

        if (["PLACED", "PENDING"].includes(status)) {

            return `
                <div class="owner-order-actions">

                    <button type="button"
                        class="status-btn confirm-btn"
                        data-order-id="${safeId}"
                        data-status="CONFIRMED">
                        Accept Order
                    </button>

                    <button type="button"
                        class="status-btn reject-btn"
                        data-order-id="${safeId}"
                        data-status="REJECTED">
                        Reject Order
                    </button>

                </div>
            `;
        }

        if (status === "CONFIRMED") {

            return `
                <div class="owner-order-actions">

                    <button type="button"
                        class="status-btn prepare-btn"
                        data-order-id="${safeId}"
                        data-status="PREPARING">
                        Start Preparing
                    </button>

                    <button type="button"
                        class="status-btn reject-btn"
                        data-order-id="${safeId}"
                        data-status="REJECTED">
                        Reject Order
                    </button>

                </div>
            `;
        }

        if (status === "PREPARING") {

            return `
                <div class="owner-order-actions">

                    <button type="button"
                        class="status-btn ready-btn"
                        data-order-id="${safeId}"
                        data-status="READY_FOR_PICKUP">
                        Ready for Pickup
                    </button>

                </div>
            `;
        }

        if (status === "READY_FOR_PICKUP") {

            return `
                <div class="owner-order-actions">

                    <button type="button"
                        class="status-btn complete-btn"
                        data-order-id="${safeId}"
                        data-status="COMPLETED">
                        Complete Order
                    </button>

                </div>
            `;
        }

        return "";
    }

    // ==========================================
    // STATUS CSS CLASSES
    // ==========================================

    function getStatusClass(status) {

        const classes = {
            PLACED: "status-pending",
            PENDING: "status-pending",
            CONFIRMED: "status-confirmed",
            PREPARING: "status-preparing",
            READY_FOR_PICKUP: "status-ready",
            COMPLETED: "status-completed",
            REJECTED: "status-rejected",
            CANCELLED: "status-rejected"
        };

        return classes[status] || "status-pending";
    }

    // ==========================================
    // UPDATE ORDER STATUS
    // ==========================================

    async function updateOrderStatus(orderId, status, button) {

        const actionNames = {
            CONFIRMED: "accept",
            REJECTED: "reject",
            PREPARING: "start preparing",
            READY_FOR_PICKUP: "mark as ready for pickup",
            COMPLETED: "complete"
        };

        const action = actionNames[status] || "update";

        if (!confirm(`Are you sure you want to ${action} this order?`)) {
            return;
        }

        const card = button.closest(".owner-order-card");
        const cardButtons = card?.querySelectorAll("button");

        if (cardButtons) {
            cardButtons.forEach(btn => btn.disabled = true);
        }

        try {

            const endpoint =
                `/api/owner/orders/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(status)}`;

            await ApiService.put(endpoint, {});

            showMessage("Order status updated successfully!", "success");

            await loadOrders();

        } catch (error) {

            console.error("Order status error:", error);

            alert(error.message || "Unable to update order status.");

            if (cardButtons) {
                cardButtons.forEach(btn => btn.disabled = false);
            }
        }
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    orderContainer.addEventListener("click", event => {

        const retryButton = event.target.closest("#retryOrdersBtn");

        if (retryButton) {
            loadOrders();
            return;
        }

        const button = event.target.closest("[data-order-id]");

        if (!button || button.disabled) return;

        updateOrderStatus(
            button.dataset.orderId,
            button.dataset.status,
            button
        );
    });

    refreshBtn.addEventListener("click", loadOrders);

    if (searchInput) {
        searchInput.addEventListener("input", applyFilters);
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", applyFilters);
    }

    // ==========================================
    // INITIAL LOAD
    // ==========================================

    loadOrders();

});
