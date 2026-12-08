
document.addEventListener("DOMContentLoaded", () => {

    // ==============================
    // AUTHENTICATION
    // ==============================

    if (typeof ApiService === "undefined") {
        alert("API service not found. Please check api.js.");
        return;
    }

    const token = ApiService.getToken();
    const role = sessionStorage.getItem("role");

    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (
        role !== "ROLE_RESTAURANT_OWNER" &&
        role !== "ROLE_ADMIN"
    ) {
        alert("Access denied! Restaurant Owner only.");
        window.location.href = "../login.html";
        return;
    }

    // ==============================
    // HTML ELEMENTS
    // ==============================

    const ordersContainer = document.getElementById("ordersContainer");
    const refreshBtn = document.getElementById("refreshBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    const pendingCount = document.getElementById("pendingCount");
    const acceptedCount = document.getElementById("acceptedCount");
    const rejectedCount = document.getElementById("rejectedCount");

    let allOrders = [];

    // ==============================
    // HELPER FUNCTIONS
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

    function getOrdersArray(response) {
        if (Array.isArray(response)) return response;

        if (Array.isArray(response?.content)) {
            return response.content;
        }

        if (Array.isArray(response?.orders)) {
            return response.orders;
        }

        return [];
    }

    // ==============================
    // STATISTICS
    // ==============================

    function updateStatistics() {

        pendingCount.textContent = allOrders.filter(order =>
            ["PLACED", "PENDING"].includes(getStatus(order))
        ).length;

        acceptedCount.textContent = allOrders.filter(order =>
            [
                "CONFIRMED",
                "PREPARING",
                "READY_FOR_PICKUP",
                "OUT_FOR_DELIVERY",
                "DELIVERED"
            ].includes(getStatus(order))
        ).length;

        rejectedCount.textContent = allOrders.filter(order =>
            getStatus(order) === "REJECTED"
        ).length;
    }

    // ==============================
    // LOAD ORDERS
    // ==============================

    async function loadOrders() {

        ordersContainer.innerHTML = `
            <div class="empty-orders">Loading orders...</div>
        `;

        refreshBtn.disabled = true;
        refreshBtn.textContent = "Loading...";

        try {

            const response = await ApiService.get("/api/owner/orders");

            allOrders = getOrdersArray(response);

            updateStatistics();
            renderOrders(allOrders);

        } catch (error) {

            console.error("Owner orders error:", error);

            ordersContainer.innerHTML = `
                <div class="empty-orders">
                    <h3>Unable to load orders</h3>
                    <p>${escapeHTML(error.message || "Please try again.")}</p>
                    <button type="button" id="retryOrdersBtn">
                        Try Again
                    </button>
                </div>
            `;

        } finally {

            refreshBtn.disabled = false;
            refreshBtn.textContent = "↻ Refresh Orders";
        }
    }

    // ==============================
    // RENDER ORDERS
    // ==============================

    function renderOrders(orders) {

        ordersContainer.innerHTML = "";

        if (!orders.length) {

            ordersContainer.innerHTML = `
                <div class="empty-orders">
                    <h3>No orders found</h3>
                    <p>Customer orders will appear here.</p>
                </div>
            `;

            return;
        }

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

            card.innerHTML = `
                <div class="owner-order-header">

                    <div>
                        <h3>Order #${escapeHTML(order.id)}</h3>
                        <small>${formatDate(order.createdAt)}</small>
                    </div>

                    <span class="order-status ${getStatusClass(status)}">
                        ${escapeHTML(status.replaceAll("_", " "))}
                    </span>

                </div>

                <div class="owner-customer-details">

                    <h4>Customer Details</h4>

                    <p>
                        <strong>Name:</strong>
                        ${escapeHTML(
                            customer.fullName ||
                            customer.name ||
                            "Customer"
                        )}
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
                        <strong>${Number(order.totalItem || 0)}</strong>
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

            ordersContainer.appendChild(card);
        });
    }

    // ==============================
    // ORDER ACTION BUTTONS
    // ==============================

    function getActionButtons(orderId, status) {

        const safeId = escapeHTML(orderId);

        if (["PLACED", "PENDING"].includes(status)) {

            return `
                <div class="owner-order-actions">

                    <button
                        class="status-btn confirm-btn"
                        data-order-id="${safeId}"
                        data-status="CONFIRMED">
                        Accept Order
                    </button>

                    <button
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

                    <button
                        class="status-btn prepare-btn"
                        data-order-id="${safeId}"
                        data-status="PREPARING">
                        Start Preparing
                    </button>

                    <button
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

                    <button
                        class="status-btn ready-btn"
                        data-order-id="${safeId}"
                        data-status="READY_FOR_PICKUP">
                        Ready for Pickup
                    </button>

                </div>
            `;
        }

        return "";
    }

    // ==============================
    // STATUS CSS CLASSES
    // ==============================

    function getStatusClass(status) {

        const classes = {
            PLACED: "status-pending",
            PENDING: "status-pending",
            CONFIRMED: "status-confirmed",
            PREPARING: "status-preparing",
            READY_FOR_PICKUP: "status-ready",
            REJECTED: "status-rejected",
            DELIVERED: "status-delivered"
        };

        return classes[status] || "status-pending";
    }

    // ==============================
    // UPDATE ORDER STATUS
    // ==============================

    async function updateOrderStatus(orderId, status, button) {

        const action = status === "REJECTED"
            ? "reject"
            : "update";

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

            // PUT request without a request body
            await ApiService.request(endpoint, {
                method: "PUT"
            });

            alert("Order status updated successfully!");

            await loadOrders();

        } catch (error) {

            console.error("Order status error:", error);

            alert(error.message || "Unable to update order status.");

            if (cardButtons) {
                cardButtons.forEach(btn => btn.disabled = false);
            }
        }
    }

    // ==============================
    // EVENT LISTENERS
    // ==============================

    ordersContainer.addEventListener("click", event => {

        const retryButton = event.target.closest("#retryOrdersBtn");

        if (retryButton) {
            loadOrders();
            return;
        }

        const button = event.target.closest("[data-order-id]");

        if (!button) return;

        updateOrderStatus(
            button.dataset.orderId,
            button.dataset.status,
            button
        );
    });

    // Refresh orders
    refreshBtn.addEventListener("click", loadOrders);

    // Logout
    logoutBtn.addEventListener("click", () => {

        ApiService.clearToken();

        window.location.href = "../login.html";
    });

    // ==============================
    // INITIAL LOAD
    // ==============================

    loadOrders();

});
