
document.addEventListener("DOMContentLoaded", () => {

    const token = ApiService.getToken();
    const role = sessionStorage.getItem("role");

    const ordersContainer =
        document.getElementById("ordersContainer");

    const pendingCount =
        document.getElementById("pendingCount");

    const acceptedCount =
        document.getElementById("acceptedCount");

    const rejectedCount =
        document.getElementById("rejectedCount");

    const refreshBtn =
        document.getElementById("refreshBtn");

    const logoutBtn =
        document.getElementById("logoutBtn");

    let orders = [];

    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (
        role !== "ROLE_RESTAURANT_OWNER" &&
        role !== "ROLE_ADMIN"
    ) {
        alert("Access denied!");
        window.location.href = "../login.html";
        return;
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

    function getStatus(order) {
        return String(order.orderStatus || "").toUpperCase();
    }

    function getCustomerName(order) {
        return order.customer?.fullName ||
            order.customer?.name ||
            "Customer";
    }

    function getCustomerPhone(order) {
        return order.customer?.mobile ||
            order.customer?.phone ||
            order.deliveryAddress?.mobile ||
            order.deliveryAddress?.phone ||
            "Not available";
    }

    function getAddress(order) {
        const address = order.deliveryAddress;

        if (!address) return "Address not available";

        return [
            address.streetAddress,
            address.city,
            address.state,
            address.pinCode,
            address.country
        ].filter(Boolean).join(", ") || "Address not available";
    }

    function getDate(order) {
        if (!order.createdAt) return "Date not available";

        const date = new Date(order.createdAt);

        return Number.isNaN(date.getTime())
            ? "Date not available"
            : date.toLocaleString("en-IN");
    }

    function getItemName(item) {
        return item.food?.name ||
            item.menuItem?.name ||
            "Food item";
    }

    function getItemPrice(item) {
        if (item.totalPrice != null) {
            return Number(item.totalPrice);
        }

        return Number(item.food?.price || 0) *
            Number(item.quantity || 1);
    }

    function getAmount(order) {
        return Number(order.totalAmount ?? order.totalPrice ?? 0);
    }

    function formatMoney(amount) {
        return "₹" + Number(amount || 0).toFixed(2);
    }

    function updateStats() {
        pendingCount.textContent = orders.filter(order =>
            ["PENDING", "PLACED"].includes(getStatus(order))
        ).length;

        acceptedCount.textContent = orders.filter(order =>
            ["CONFIRMED", "ACCEPTED"].includes(getStatus(order))
        ).length;

        rejectedCount.textContent = orders.filter(order =>
            getStatus(order) === "REJECTED"
        ).length;
    }

    function renderOrders() {

        const pendingOrders = orders.filter(order =>
            ["PENDING", "PLACED"].includes(getStatus(order))
        );

        updateStats();

        if (pendingOrders.length === 0) {
            ordersContainer.innerHTML = `
                <div class="empty-orders">
                    <h3>No pending orders</h3>
                    <p>New customer orders will appear here.</p>
                </div>
            `;
            return;
        }

        ordersContainer.innerHTML = pendingOrders.map(order => {

            const items = Array.isArray(order.items)
                ? order.items
                : [];

            return `
                <div class="order-card">

                    <div class="order-top">
                        <div>
                            <h3>Order #${escapeHTML(order.id)}</h3>

                            <div class="order-id">
                                Customer: ${escapeHTML(getCustomerName(order))}
                            </div>

                            <div class="order-date">
                                ${escapeHTML(getDate(order))}
                            </div>
                        </div>

                        <span class="order-status">
                            ${escapeHTML(getStatus(order))}
                        </span>
                    </div>

                    <div class="customer-info">
                        <strong>Phone:</strong>
                        ${escapeHTML(getCustomerPhone(order))}

                        <br>

                        <strong>Delivery Address:</strong>
                        ${escapeHTML(getAddress(order))}
                    </div>

                    <div class="order-items">

                        ${items.map(item => `
                            <div class="order-item">
                                <span>
                                    ${escapeHTML(getItemName(item))}
                                    × ${Number(item.quantity || 1)}
                                </span>

                                <span>
                                    ${escapeHTML(formatMoney(getItemPrice(item)))}
                                </span>
                            </div>
                        `).join("")}

                        <div class="order-total">
                            <span>Total Amount</span>
                            <span>${escapeHTML(formatMoney(getAmount(order)))}</span>
                        </div>

                    </div>

                    <div class="order-actions">

                        <button
                            class="accept-btn"
                            data-order-id="${escapeHTML(order.id)}"
                            data-status="CONFIRMED">
                            Accept Order
                        </button>

                        <button
                            class="reject-btn"
                            data-order-id="${escapeHTML(order.id)}"
                            data-status="REJECTED">
                            Reject Order
                        </button>

                    </div>

                </div>
            `;

        }).join("");
    }

    async function loadOrders() {

        ordersContainer.innerHTML = `
            <div class="empty-orders">
                Loading orders...
            </div>
        `;

        refreshBtn.disabled = true;
        refreshBtn.textContent = "Loading...";

        try {
            const response =
                await ApiService.get("/api/owner/orders");

            orders = Array.isArray(response)
                ? response
                : response?.data || [];

            renderOrders();

        } catch (error) {
            console.error("Orders loading error:", error);

            ordersContainer.innerHTML = `
                <div class="empty-orders">
                    <h3>Unable to load orders</h3>
                    <p>${escapeHTML(error.message || "Please try again.")}</p>
                </div>
            `;

        } finally {
            refreshBtn.disabled = false;
            refreshBtn.textContent = "↻ Refresh Orders";
        }
    }

    async function updateStatus(orderId, status, button) {

        const action = status === "CONFIRMED"
            ? "accept"
            : "reject";

        if (!confirm(`Are you sure you want to ${action} this order?`)) {
            return;
        }

        const buttons = document.querySelectorAll(
            `[data-order-id="${CSS.escape(String(orderId))}"]`
        );

        buttons.forEach(item => item.disabled = true);

        try {
            const endpoint =
                `/api/owner/orders/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(status)}`;

            await ApiService.put(endpoint, null);

            alert(
                status === "CONFIRMED"
                    ? "Order accepted successfully!"
                    : "Order rejected successfully!"
            );

            await loadOrders();

        } catch (error) {
            console.error("Order update error:", error);

            alert(
                "Unable to update order: " +
                (error.message || "Please try again.")
            );

            buttons.forEach(item => item.disabled = false);
        }
    }

    ordersContainer.addEventListener("click", event => {

        const button = event.target.closest("[data-order-id]");

        if (!button) return;

        updateStatus(
            button.dataset.orderId,
            button.dataset.status,
            button
        );
    });

    refreshBtn.addEventListener("click", loadOrders);

    logoutBtn.addEventListener("click", () => {
        ApiService.clearToken();
        window.location.href = "../login.html";
    });

    loadOrders();
});
