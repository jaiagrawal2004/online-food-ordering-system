
document.addEventListener("DOMContentLoaded", () => {
    const orderContainer = document.getElementById("orderContainer");
    const loading = document.getElementById("loading");
    const emptyState = document.getElementById("emptyState");
    const refreshBtn = document.getElementById("refreshBtn");
    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");
    const messageBox = document.getElementById("message");

    let allOrders = [];

    const statusLabels = {
        PLACED: "Placed",
        PENDING: "Pending",
        CONFIRMED: "Confirmed",
        REJECTED: "Rejected",
        PREPARING: "Preparing",
        READY_FOR_PICKUP: "Ready for Pickup",
        CANCELLED: "Cancelled",
        COMPLETED: "Completed"
    };

    // HTML special characters protection
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // Show success/error message
    function showMessage(text, type = "success") {
        messageBox.textContent = text;
        messageBox.className = `message ${type}`;
        messageBox.hidden = false;

        window.clearTimeout(showMessage.timer);

        showMessage.timer = window.setTimeout(() => {
            messageBox.hidden = true;
        }, 4500);
    }

    function getErrorMessage(error) {
        return error?.response?.data?.message ||
            error?.data?.message ||
            error?.message ||
            "Something went wrong. Please try again.";
    }

    // Get order status
    function getStatus(order) {
        return String(order?.orderStatus || "PLACED").toUpperCase();
    }

    // Customer details
    function getCustomerName(order) {
        return order?.customer?.fullName ||
            order?.customer?.name ||
            order?.customer?.email ||
            "Customer";
    }

    function getCustomerPhone(order) {
        return order?.customer?.mobile ||
            order?.customer?.phone ||
            order?.customer?.phoneNumber ||
            "";
    }

    // Delivery address
    function getAddress(order) {
        const address = order?.deliveryAddress;

        if (!address) {
            return "Address not available";
        }

        if (typeof address === "string") {
            return address;
        }

        return [
            address.streetAddress,
            address.city,
            address.state,
            address.postalCode,
            address.country
        ].filter(Boolean).join(", ") || "Address not available";
    }

    // Payment details
    function getPaymentMethod(order) {
        const payment = order?.payment;

        if (!payment) {
            return "Not available";
        }

        return payment.paymentMethod ||
            payment.method ||
            payment.paymentType ||
            "Not available";
    }

    function getPaymentStatus(order) {
        const payment = order?.payment;

        if (!payment) {
            return "Not available";
        }

        return payment.paymentStatus ||
            payment.status ||
            "Not available";
    }

    // Amount
    function getAmount(order) {
        return Number(order?.totalAmount ?? order?.totalPrice ?? 0);
    }

    function formatCurrency(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    }

    // Date
    function formatDate(dateValue) {
        if (!dateValue) {
            return "Date not available";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date not available";
        }

        return date.toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    // Order items
    function getItems(order) {
        return Array.isArray(order?.items) ? order.items : [];
    }

    function getFoodName(item) {
        return item?.food?.name ||
            item?.foodName ||
            item?.name ||
            "Food item";
    }

    function getItemPrice(item) {
        return Number(item?.totalPrice ?? 0);
    }

    // Calculate total quantity safely
    function getTotalItems(order) {
        const savedTotal = Number(order?.totalItem || 0);

        if (savedTotal > 0) {
            return savedTotal;
        }

        return getItems(order).reduce((sum, item) => {
            return sum + Number(item?.quantity || 0);
        }, 0);
    }

    // Owner allowed status actions
    function getAllowedActions(status) {
        switch (status) {
            case "PLACED":
            case "PENDING":
                return [
                    {
                        status: "CONFIRMED",
                        label: "Confirm",
                        className: "btn-confirm"
                    },
                    {
                        status: "REJECTED",
                        label: "Reject",
                        className: "btn-reject"
                    }
                ];

            case "CONFIRMED":
                return [
                    {
                        status: "PREPARING",
                        label: "Start Preparing",
                        className: "btn-prepare"
                    },
                    {
                        status: "REJECTED",
                        label: "Reject",
                        className: "btn-reject"
                    }
                ];

            case "PREPARING":
                return [
                    {
                        status: "READY_FOR_PICKUP",
                        label: "Ready for Pickup",
                        className: "btn-ready"
                    }
                ];

            default:
                return [];
        }
    }

    // Dashboard statistics
    function updateStats() {
        document.getElementById("totalOrders").textContent =
            allOrders.length;

        document.getElementById("newOrders").textContent =
            allOrders.filter(order =>
                ["PLACED", "PENDING"].includes(getStatus(order))
            ).length;

        document.getElementById("preparingOrders").textContent =
            allOrders.filter(order =>
                getStatus(order) === "PREPARING"
            ).length;

        document.getElementById("readyOrders").textContent =
            allOrders.filter(order =>
                getStatus(order) === "READY_FOR_PICKUP"
            ).length;
    }

    // Render orders
    function renderOrders() {
        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filteredOrders = allOrders.filter(order => {
            const orderId = String(order?.id ?? "").toLowerCase();

            const customerName =
                getCustomerName(order).toLowerCase();

            const customerEmail =
                String(order?.customer?.email || "").toLowerCase();

            const matchesSearch =
                orderId.includes(searchTerm) ||
                customerName.includes(searchTerm) ||
                customerEmail.includes(searchTerm);

            const matchesStatus =
                !selectedStatus ||
                getStatus(order) === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        orderContainer.innerHTML = "";

        if (filteredOrders.length === 0) {
            emptyState.hidden = false;

            emptyState.querySelector("h3").textContent =
                allOrders.length === 0
                    ? "No Orders Found"
                    : "No Matching Orders";

            emptyState.querySelector("p").textContent =
                allOrders.length === 0
                    ? "New customer orders will appear here."
                    : "Try changing your search or status filter.";

            return;
        }

        emptyState.hidden = true;

        orderContainer.innerHTML = filteredOrders.map(order => {
            const status = getStatus(order);
            const actions = getAllowedActions(status);
            const items = getItems(order);

            // Food items HTML
            const itemsHTML = items.length
                ? items.map(item => `
                    <div class="order-item">
                        <div>
                            <strong>
                                ${escapeHTML(getFoodName(item))}
                            </strong>

                            <span>
                                Qty: ${escapeHTML(item.quantity ?? 1)}
                            </span>

                            ${
                                Array.isArray(item.ingredients) &&
                                item.ingredients.length
                                    ? `<small>
                                        Ingredients:
                                        ${escapeHTML(item.ingredients.join(", "))}
                                       </small>`
                                    : ""
                            }
                        </div>

                        <strong>
                            ${formatCurrency(getItemPrice(item))}
                        </strong>
                    </div>
                `).join("")
                : `<p class="muted-text">
                    Order items are not available.
                   </p>`;

            // Status buttons
            const actionsHTML = actions.length
                ? actions.map(action => `
                    <button
                        type="button"
                        class="action-btn ${action.className}"
                        data-status="${action.status}"
                    >
                        ${action.label}
                    </button>
                `).join("")
                : `<span class="no-action">
                    No action available
                   </span>`;

            return `
                <article
                    class="order-card"
                    data-order-id="${escapeHTML(order.id)}"
                >

                    <div class="order-card-header">
                        <div>
                            <h3>
                                Order #${escapeHTML(order.id)}
                            </h3>

                            <p class="order-date">
                                ${escapeHTML(formatDate(order.createdAt))}
                            </p>
                        </div>

                        <span class="status-badge status-${escapeHTML(status.toLowerCase())}">
                            ${escapeHTML(statusLabels[status] || status)}
                        </span>
                    </div>

                    <div class="order-details-grid">

                        <div class="detail-block">
                            <span class="detail-label">
                                Customer
                            </span>

                            <strong>
                                ${escapeHTML(getCustomerName(order))}
                            </strong>

                            ${
                                getCustomerPhone(order)
                                    ? `<span>${escapeHTML(getCustomerPhone(order))}</span>`
                                    : ""
                            }

                            ${
                                order?.customer?.email
                                    ? `<span>${escapeHTML(order.customer.email)}</span>`
                                    : ""
                            }
                        </div>

                        <div class="detail-block">
                            <span class="detail-label">
                                Delivery Address
                            </span>

                            <strong>
                                ${escapeHTML(getAddress(order))}
                            </strong>
                        </div>

                        <div class="detail-block">
                            <span class="detail-label">
                                Payment Method
                            </span>

                            <strong>
                                ${escapeHTML(getPaymentMethod(order))}
                            </strong>

                            <span>
                                Payment: ${escapeHTML(getPaymentStatus(order))}
                            </span>
                        </div>

                        <div class="detail-block">
                            <span class="detail-label">
                                Total Items
                            </span>

                            <strong>
                                ${escapeHTML(getTotalItems(order))}
                            </strong>
                        </div>

                    </div>

                    <div class="order-items-section">
                        <h4>Ordered Items</h4>
                        ${itemsHTML}
                    </div>

                    <div class="order-card-footer">

                        <div class="order-total">
                            <span>Total Amount</span>

                            <strong>
                                ${formatCurrency(getAmount(order))}
                            </strong>
                        </div>

                        <div class="order-actions">
                            ${actionsHTML}
                        </div>

                    </div>

                </article>
            `;
        }).join("");
    }

    // Load restaurant owner orders
    async function loadOrders() {
        if (!ApiService.getToken()) {
            showMessage(
                "Login session not found. Please login again.",
                "error"
            );
            return;
        }

        loading.hidden = false;
        emptyState.hidden = true;
        orderContainer.innerHTML = "";
        refreshBtn.disabled = true;

        try {
            const response = await ApiService.get("/api/owner/orders");

            const data = response?.data ?? response;

            allOrders = Array.isArray(data)
                ? data
                : Array.isArray(data?.content)
                    ? data.content
                    : [];

            updateStats();
            renderOrders();

        } catch (error) {
            console.error("Load owner orders error:", error);

            allOrders = [];
            updateStats();

            showMessage(getErrorMessage(error), "error");

            emptyState.hidden = false;

            emptyState.querySelector("h3").textContent =
                "Unable to Load Orders";

            emptyState.querySelector("p").textContent =
                "Please refresh the page or login again.";

        } finally {
            loading.hidden = true;
            refreshBtn.disabled = false;
        }
    }

    // Update order status
    async function updateOrderStatus(orderId, newStatus, button) {
        const card = button.closest(".order-card");

        if (!orderId || !card) {
            showMessage("Order information is missing.", "error");
            return;
        }

        const order = allOrders.find(
            item => String(item.id) === String(orderId)
        );

        if (!order) {
            showMessage(
                "Order not found. Please refresh orders.",
                "error"
            );
            return;
        }

        const oldText = button.textContent;

        button.disabled = true;
        button.textContent = "Updating...";

        try {
            const url =
                `/api/owner/orders/${encodeURIComponent(orderId)}/status` +
                `?status=${encodeURIComponent(newStatus)}`;

            await ApiService.put(url, {});

            showMessage(
                `Order #${orderId} updated to ${statusLabels[newStatus] || newStatus}.`,
                "success"
            );

            await loadOrders();

        } catch (error) {
            console.error("Update order status error:", error);

            button.disabled = false;
            button.textContent = oldText;

            showMessage(getErrorMessage(error), "error");
        }
    }

    // Refresh button
    refreshBtn.addEventListener("click", loadOrders);

    // Search
    searchInput.addEventListener("input", renderOrders);

    // Status filter
    statusFilter.addEventListener("change", renderOrders);

    // Status action buttons
    orderContainer.addEventListener("click", event => {
        const button = event.target.closest("button[data-status]");

        if (!button) {
            return;
        }

        const card = button.closest(".order-card");

        const orderId = card?.dataset.orderId;
        const newStatus = button.dataset.status;

        updateOrderStatus(orderId, newStatus, button);
    });

    // Initial load
    loadOrders();
});
