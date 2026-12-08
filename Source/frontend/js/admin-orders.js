
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // DOM ELEMENTS
    // ==========================================

    const ordersTableBody = document.getElementById("ordersTableBody");

    const totalOrders = document.getElementById("totalOrders");
    const pendingOrders = document.getElementById("pendingOrders");
    const confirmedOrders = document.getElementById("confirmedOrders");
    const deliveredOrders = document.getElementById("deliveredOrders");

    const searchInput = document.getElementById("searchOrder");
    const statusFilter = document.getElementById("statusFilter");
    const paymentFilter = document.getElementById("paymentFilter");

    const refreshBtn = document.getElementById("refreshBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    const orderModal = document.getElementById("orderModal");
    const orderDetails = document.getElementById("orderDetails");
    const closeModalBtn = document.getElementById("closeModalBtn");

    let allOrders = [];
    let isLoading = false;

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
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function getOrderArray(response) {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        if (Array.isArray(response?.content)) return response.content;
        if (Array.isArray(response?.data?.content)) {
            return response.data.content;
        }
        return [];
    }

    function showMessage(message, type = "success") {
        let toast = document.getElementById("adminOrderToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "adminOrderToast";
            toast.style.cssText = `
                position:fixed;
                top:20px;
                right:20px;
                z-index:99999;
                padding:14px 20px;
                border-radius:8px;
                color:white;
                font-weight:600;
                max-width:350px;
                box-shadow:0 4px 15px rgba(0,0,0,.2);
            `;
            document.body.appendChild(toast);
        }

        toast.style.background =
            type === "error" ? "#dc2626" : "#15803d";

        toast.textContent = message;
        toast.style.display = "block";

        clearTimeout(toast.timer);

        toast.timer = setTimeout(() => {
            toast.style.display = "none";
        }, 3500);
    }

    // ==========================================
    // ORDER DATA
    // ==========================================

    function getStatus(order) {
        return String(order?.orderStatus || "UNKNOWN").toUpperCase();
    }

    function getStatusClass(status) {
        const classes = {
            PENDING: "status-pending",
            PLACED: "status-placed",
            CONFIRMED: "status-confirmed",
            PREPARING: "status-preparing",
            READY_FOR_PICKUP: "status-ready",
            OUT_FOR_DELIVERY: "status-out-for-delivery",
            DELIVERED: "status-delivered",
            COMPLETED: "status-completed",
            REJECTED: "status-rejected",
            CANCELLED: "status-cancelled"
        };

        return classes[status] || "status-default";
    }

    function getPaymentStatus(order) {
        return String(
            order?.payment?.paymentStatus ||
            order?.payment?.status ||
            "UNKNOWN"
        ).toUpperCase();
    }

    function getPaymentMethod(order) {
        return String(
            order?.payment?.paymentMethod ||
            order?.payment?.method ||
            "—"
        ).toUpperCase();
    }

    function getCustomerName(order) {
        const customer = order?.customer;

        return customer?.fullName ||
            customer?.name ||
            customer?.email ||
            "Customer";
    }

    function getOrderAmount(order) {
        return order?.totalAmount ??
            order?.totalPrice ??
            order?.payment?.amount ??
            0;
    }

    function getItems(order) {
        return Array.isArray(order?.items) ? order.items : [];
    }

    function getItemCount(order) {
        if (order?.totalItem != null) {
            return order.totalItem;
        }

        return getItems(order).reduce((sum, item) => {
            return sum + Number(item?.quantity || 0);
        }, 0);
    }

    function isFinalStatus(status) {
        return [
            "CANCELLED",
            "REJECTED",
            "DELIVERED",
            "COMPLETED"
        ].includes(status);
    }

    // ==========================================
    // STATISTICS
    // ==========================================

    function updateStatistics(orders) {

        totalOrders.textContent = orders.length;

        pendingOrders.textContent = orders.filter(order =>
            ["PENDING", "PLACED"].includes(getStatus(order))
        ).length;

        confirmedOrders.textContent = orders.filter(order =>
            getStatus(order) === "CONFIRMED"
        ).length;

        deliveredOrders.textContent = orders.filter(order =>
            ["DELIVERED", "COMPLETED"].includes(getStatus(order))
        ).length;
    }

    // ==========================================
    // STATUS OPTIONS
    // ==========================================

    function getStatusOptions(order) {

        const current = getStatus(order);

        const transitions = {
            PLACED: ["CONFIRMED", "REJECTED"],
            PENDING: ["CONFIRMED", "REJECTED"],
            CONFIRMED: ["PREPARING", "REJECTED"],
            PREPARING: ["READY_FOR_PICKUP"],
            READY_FOR_PICKUP: ["COMPLETED"]
        };

        return transitions[current] || [];
    }

    // ==========================================
    // RENDER ORDERS TABLE
    // ==========================================

    function renderOrders(orders) {

        if (!orders.length) {
            ordersTableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-message">
                        No orders found.
                    </td>
                </tr>
            `;
            return;
        }

        ordersTableBody.innerHTML = orders.map(order => {

            const status = getStatus(order);
            const paymentStatus = getPaymentStatus(order);
            const paymentMethod = getPaymentMethod(order);

            const options = getStatusOptions(order);

            const statusOptionsHTML = options.map(option => `
                <option value="${option}">
                    ${option.replaceAll("_", " ")}
                </option>
            `).join("");

            const canCancel = [
                "PLACED",
                "PENDING",
                "CONFIRMED"
            ].includes(status);

            return `
                <tr>

                    <td class="order-id">
                        #${escapeHTML(order.id)}
                    </td>

                    <td>
                        <span class="customer-name">
                            ${escapeHTML(getCustomerName(order))}
                        </span>
                    </td>

                    <td>
                        ${escapeHTML(formatDate(order.createdAt))}
                    </td>

                    <td>
                        ${escapeHTML(getItemCount(order))}
                    </td>

                    <td>
                        <strong>
                            ${escapeHTML(formatCurrency(getOrderAmount(order)))}
                        </strong>
                    </td>

                    <td>
                        <span class="payment-badge">
                            ${escapeHTML(paymentStatus)}
                        </span>
                        <br>
                        <small>
                            ${escapeHTML(paymentMethod)}
                        </small>
                    </td>

                    <td>
                        <span class="status-badge ${getStatusClass(status)}">
                            ${escapeHTML(status.replaceAll("_", " "))}
                        </span>
                    </td>

                    <td>
                        <button
                            class="view-btn"
                            data-action="view"
                            data-order-id="${escapeHTML(order.id)}">
                            View
                        </button>

                        ${
                            options.length
                            ? `
                                <select
                                    class="admin-status-select"
                                    id="status-${escapeHTML(order.id)}">
                                    <option value="">Update Status</option>
                                    ${statusOptionsHTML}
                                </select>

                                <button
                                    class="view-btn"
                                    data-action="update"
                                    data-order-id="${escapeHTML(order.id)}">
                                    Update
                                </button>
                            `
                            : ""
                        }

                        ${
                            canCancel
                            ? `
                                <button
                                    class="view-btn"
                                    data-action="cancel"
                                    data-order-id="${escapeHTML(order.id)}"
                                    style="background:#dc2626;color:white;">
                                    Cancel
                                </button>
                            `
                            : ""
                        }

                    </td>

                </tr>
            `;

        }).join("");
    }

    // ==========================================
    // SEARCH AND FILTER
    // ==========================================

    function applyFilters() {

        const searchText = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value.toUpperCase();
        const selectedPayment = paymentFilter.value.toUpperCase();

        const filteredOrders = allOrders.filter(order => {

            const customer = getCustomerName(order).toLowerCase();
            const orderId = String(order.id ?? "").toLowerCase();

            const matchesSearch =
                !searchText ||
                customer.includes(searchText) ||
                orderId.includes(searchText);

            const matchesStatus =
                !selectedStatus ||
                getStatus(order) === selectedStatus;

            const matchesPayment =
                !selectedPayment ||
                getPaymentStatus(order) === selectedPayment ||
                getPaymentMethod(order) === selectedPayment;

            return matchesSearch && matchesStatus && matchesPayment;
        });

        renderOrders(filteredOrders);
    }

    // ==========================================
    // ORDER DETAILS MODAL
    // ==========================================

    function showOrderDetails(order) {

        const address = order?.deliveryAddress || {};
        const customer = order?.customer || {};
        const items = getItems(order);

        const addressText = [
            address.streetAddress,
            address.city,
            address.state,
            address.pinCode,
            address.country
        ].filter(Boolean).join(", ") || "Address not available";

        const itemsHTML = items.length
            ? items.map(item => {

                const foodName =
                    item?.food?.name ||
                    item?.foodName ||
                    "Food item";

                return `
                    <div class="detail-item">
                        <span>
                            ${escapeHTML(foodName)}
                            × ${escapeHTML(item?.quantity ?? 1)}
                        </span>

                        <strong>
                            ${escapeHTML(formatCurrency(item?.totalPrice ?? 0))}
                        </strong>
                    </div>
                `;

            }).join("")
            : `<p class="empty-message">No item details available.</p>`;

        orderDetails.innerHTML = `

            <div class="detail-grid">

                <div class="detail-box">
                    <small>Order ID</small>
                    <strong>#${escapeHTML(order.id)}</strong>
                </div>

                <div class="detail-box">
                    <small>Order Date</small>
                    <strong>${escapeHTML(formatDate(order.createdAt))}</strong>
                </div>

                <div class="detail-box">
                    <small>Customer</small>
                    <strong>${escapeHTML(getCustomerName(order))}</strong>
                </div>

                <div class="detail-box">
                    <small>Email</small>
                    <strong>${escapeHTML(customer.email || "—")}</strong>
                </div>

                <div class="detail-box">
                    <small>Order Status</small>
                    <strong>${escapeHTML(getStatus(order))}</strong>
                </div>

                <div class="detail-box">
                    <small>Payment Status</small>
                    <strong>${escapeHTML(getPaymentStatus(order))}</strong>
                </div>

                <div class="detail-box">
                    <small>Payment Method</small>
                    <strong>${escapeHTML(getPaymentMethod(order))}</strong>
                </div>

                <div class="detail-box">
                    <small>Delivery Address</small>
                    <strong>${escapeHTML(addressText)}</strong>
                </div>

            </div>

            <h3 class="detail-heading">Ordered Items</h3>

            ${itemsHTML}

            <div class="detail-total">
                <span>Total Amount</span>
                <span>${escapeHTML(formatCurrency(getOrderAmount(order)))}</span>
            </div>
        `;

        orderModal.classList.remove("hidden");
    }

    // ==========================================
    // ADMIN: UPDATE ORDER STATUS
    // ==========================================

    async function updateOrderStatus(orderId) {

        const select = document.getElementById(`status-${orderId}`);
        const newStatus = select?.value;

        if (!newStatus) {
            showMessage("Please select an order status.", "error");
            return;
        }

        if (!confirm(`Change order #${orderId} to ${newStatus}?`)) {
            return;
        }

        try {

            await ApiService.put(
                `/api/admin/orders/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(newStatus)}`
            );

            showMessage("Order status updated successfully.");

            await loadOrders();

        } catch (error) {

            console.error("Order status update error:", error);

            showMessage(
                error.message || "Could not update order status.",
                "error"
            );
        }
    }

    // ==========================================
    // ADMIN: CANCEL ORDER
    // ==========================================

    async function cancelOrder(orderId) {

        const order = allOrders.find(item =>
            String(item.id) === String(orderId)
        );

        if (!order) return;

        const paymentStatus = getPaymentStatus(order);

        if (paymentStatus === "PAID") {
            showMessage(
                "Paid order cancellation requires refund handling. Please verify refund policy first.",
                "error"
            );
            return;
        }

        if (!confirm(`Are you sure you want to cancel order #${orderId}?`)) {
            return;
        }

        try {

            await ApiService.delete(
                `/api/admin/order/${encodeURIComponent(orderId)}`
            );

            showMessage("Order cancelled successfully.");

            await loadOrders();

        } catch (error) {

            console.error("Order cancellation error:", error);

            showMessage(
                error.message || "Could not cancel order.",
                "error"
            );
        }
    }

    // ==========================================
    // LOAD ORDERS FROM BACKEND
    // ==========================================

    async function loadOrders() {

        if (isLoading) return;

        isLoading = true;

        refreshBtn.disabled = true;
        refreshBtn.textContent = "Loading...";

        try {

            if (
                typeof ApiService === "undefined" ||
                typeof ApiService.get !== "function"
            ) {
                throw new Error("ApiService is not available. Check api.js.");
            }

            const response =
                await ApiService.get("/api/admin/orders");

            allOrders = getOrderArray(response);

            updateStatistics(allOrders);
            applyFilters();

        } catch (error) {

            console.error("Admin orders loading error:", error);

            ordersTableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-message">
                        Could not load orders.
                        <br><br>
                        ${escapeHTML(error.message || "Unknown error")}
                    </td>
                </tr>
            `;

            updateStatistics([]);

        } finally {

            isLoading = false;

            refreshBtn.disabled = false;
            refreshBtn.textContent = "Refresh Orders";
        }
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    searchInput.addEventListener("input", applyFilters);
    statusFilter.addEventListener("change", applyFilters);
    paymentFilter.addEventListener("change", applyFilters);

    refreshBtn.addEventListener("click", loadOrders);

    ordersTableBody.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const orderId = button.dataset.orderId;
        const action = button.dataset.action;

        if (action === "view") {

            const order = allOrders.find(item =>
                String(item.id) === String(orderId)
            );

            if (order) showOrderDetails(order);

        } else if (action === "update") {

            updateOrderStatus(orderId);

        } else if (action === "cancel") {

            cancelOrder(orderId);
        }
    });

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

    logoutBtn.addEventListener("click", () => {
        ApiService.clearToken();
        window.location.href = "../login.html";
    });

    // ==========================================
    // INITIAL LOAD + AUTO REFRESH
    // ==========================================

    loadOrders();

    // Refresh order data every 5 seconds
    const autoRefreshInterval = setInterval(() => {
        if (!document.hidden && !isLoading) {
            loadOrders();
        }
    }, 5000);

    window.addEventListener("beforeunload", () => {
        clearInterval(autoRefreshInterval);
    });

});
