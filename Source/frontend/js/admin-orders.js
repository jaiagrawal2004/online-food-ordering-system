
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
        const amount = Number(value ?? 0);

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(amount);
    }

    function formatDate(value) {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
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

        if (!customer) {
            return "Customer";
        }

        return customer.fullName ||
            customer.name ||
            customer.email ||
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

    // ==========================================
    // STATISTICS
    // ==========================================

    function updateStatistics(orders) {

        totalOrders.textContent = orders.length;

        pendingOrders.textContent = orders.filter(order =>
            getStatus(order) === "PENDING"
        ).length;

        confirmedOrders.textContent = orders.filter(order =>
            getStatus(order) === "CONFIRMED"
        ).length;

        deliveredOrders.textContent = orders.filter(order =>
            ["DELIVERED", "COMPLETED"].includes(getStatus(order))
        ).length;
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

            return `
                <tr>

                    <td class="order-id">
                        #${escapeHTML(order.id ?? "—")}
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
                            data-order-id="${escapeHTML(order.id)}">
                            View Details
                        </button>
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

        const selectedStatus =
            statusFilter.value.toUpperCase();

        const selectedPayment =
            paymentFilter.value.toUpperCase();

        const filteredOrders = allOrders.filter(order => {

            const customer =
                getCustomerName(order).toLowerCase();

            const orderId =
                String(order.id ?? "").toLowerCase();

            const matchesSearch =
                !searchText ||
                customer.includes(searchText) ||
                orderId.includes(searchText);

            const matchesStatus =
                !selectedStatus ||
                getStatus(order) === selectedStatus;

            const paymentStatus = getPaymentStatus(order);
            const paymentMethod = getPaymentMethod(order);

            const matchesPayment =
                !selectedPayment ||
                paymentStatus === selectedPayment ||
                paymentMethod === selectedPayment;

            return matchesSearch &&
                matchesStatus &&
                matchesPayment;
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
                            ${escapeHTML(
                                formatCurrency(item?.totalPrice ?? 0)
                            )}
                        </strong>

                    </div>
                `;

            }).join("")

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
                    <small>Customer</small>
                    <strong>
                        ${escapeHTML(getCustomerName(order))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Email</small>
                    <strong>
                        ${escapeHTML(customer.email || "—")}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Order Status</small>
                    <strong>${escapeHTML(getStatus(order))}</strong>
                </div>

                <div class="detail-box">
                    <small>Payment Status</small>
                    <strong>
                        ${escapeHTML(getPaymentStatus(order))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Payment Method</small>
                    <strong>
                        ${escapeHTML(getPaymentMethod(order))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Delivery Address</small>
                    <strong>${escapeHTML(addressText)}</strong>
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
    // LOAD ORDERS FROM BACKEND
    // ==========================================

    async function loadOrders() {

        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-message">
                    Loading orders...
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

            allOrders = getOrderArray(response);

            updateStatistics(allOrders);
            applyFilters();

        } catch (error) {

            console.error(
                "Admin orders loading error:",
                error
            );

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

    // View Details
    ordersTableBody.addEventListener("click", event => {

        const button = event.target.closest("[data-order-id]");

        if (!button) {
            return;
        }

        const order = allOrders.find(item =>
            String(item.id) === button.dataset.orderId
        );

        if (order) {
            showOrderDetails(order);
        }
    });

    // Close Modal
    closeModalBtn.addEventListener("click", () => {
        orderModal.classList.add("hidden");
    });

    orderModal.addEventListener("click", event => {

        if (event.target === orderModal) {
            orderModal.classList.add("hidden");
        }
    });

    // ESC key closes modal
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

    loadOrders();

});
