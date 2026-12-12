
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

        const amount = Number(value ?? 0);

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number.isFinite(amount) ? amount : 0);
    }

    function formatDate(value) {

        if (!value) {
            return "Date not available";
        }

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

        if (Array.isArray(response?.orders)) {
            return response.orders;
        }

        if (Array.isArray(response?.data?.content)) {
            return response.data.content;
        }

        if (Array.isArray(response?.data?.orders)) {
            return response.data.orders;
        }

        return [];
    }

    function getOrderId(order) {

        return order?.id ?? order?.orderId ?? "—";
    }

    function getOrderStatus(order) {

        return String(
            order?.orderStatus || order?.status || ""
        ).toUpperCase();
    }

    function getCustomerName(order) {

        return String(
            order?.customer?.fullName ||
            order?.customer?.name ||
            order?.customer?.email ||
            order?.customerName ||
            "Customer"
        );
    }

    function getCustomerPhone(order) {

        return String(
            order?.customer?.mobile ||
            order?.customer?.phone ||
            order?.customer?.phoneNumber ||
            order?.deliveryAddress?.mobile ||
            order?.deliveryAddress?.phone ||
            "Not available"
        );
    }

    function getCustomerEmail(order) {

        return String(
            order?.customer?.email ||
            order?.customerEmail ||
            "Not available"
        );
    }

    function getAddress(order) {

        const address = order?.deliveryAddress;

        if (!address) {
            return "Address not available";
        }

        // Address may be a simple string
        if (typeof address === "string") {
            return address;
        }

        return [
            address.streetAddress,
            address.city,
            address.state,
            address.pinCode,
            address.zipCode,
            address.country
        ]
            .filter(Boolean)
            .join(", ") || "Address not available";
    }

    function getItems(order) {

        return Array.isArray(order?.items)
            ? order.items
            : [];
    }

    function getItemName(item) {

        return String(
            item?.food?.name ||
            item?.menuItem?.name ||
            item?.foodName ||
            item?.name ||
            "Food item"
        );
    }

    function getItemPrice(item) {

        if (item?.totalPrice != null) {
            return Number(item.totalPrice) || 0;
        }

        if (item?.price != null) {
            return Number(item.price) *
                Number(item?.quantity || 1);
        }

        return Number(item?.food?.price || 0) *
            Number(item?.quantity || 1);
    }

    function getItemCount(order) {

        if (order?.totalItem != null) {
            return Number(order.totalItem) || 0;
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
        ) || 0;
    }

    function getOrderDate(order) {

        return order?.createdAt ||
            order?.orderDate ||
            order?.createdDate ||
            null;
    }

    // ==========================================
    // MESSAGE HANDLING
    // ==========================================

    function showMessage(message, type = "error") {

        let messageBox =
            document.getElementById("pageMessage");

        if (!messageBox) {

            messageBox = document.createElement("div");
            messageBox.id = "pageMessage";

            messageBox.style.cssText = `
                padding: 12px;
                margin: 12px 0;
                border-radius: 8px;
                font-size: 14px;
            `;

            const main = document.querySelector("main");

            if (main) {
                main.prepend(messageBox);
            } else {
                document.body.prepend(messageBox);
            }
        }

        messageBox.textContent = message;

        messageBox.style.background =
            type === "success" ? "#dcfce7" : "#fee2e2";

        messageBox.style.color =
            type === "success" ? "#166534" : "#991b1b";
    }

    // ==========================================
    // STATISTICS
    // ==========================================

    function updateStatistics(orders) {

        if (totalPendingOrders) {

            totalPendingOrders.textContent =
                orders.length;
        }

        const totalValue = orders.reduce((sum, order) => {

            return sum + getOrderAmount(order);

        }, 0);

        if (pendingOrderValue) {

            pendingOrderValue.textContent =
                formatCurrency(totalValue);
        }
    }

    // ==========================================
    // RENDER ORDERS
    // ==========================================

    function renderOrders(orders) {

        if (!ordersTableBody) {
            console.error("ordersTableBody element not found.");
            return;
        }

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
            const orderId = getOrderId(order);

            return `
                <tr>

                    <td class="order-id">
                        #${escapeHTML(orderId)}
                    </td>

                    <td class="customer-name">
                        ${escapeHTML(getCustomerName(order))}
                    </td>

                    <td>
                        ${escapeHTML(formatDate(getOrderDate(order)))}
                    </td>

                    <td>
                        ${escapeHTML(getItemCount(order))}
                    </td>

                    <td class="amount">
                        ${escapeHTML(formatCurrency(getOrderAmount(order)))}
                    </td>

                    <td>
                        <span class="status-badge ${escapeHTML(status.toLowerCase())}">
                            ${escapeHTML(status || "UNKNOWN")}
                        </span>
                    </td>

                    <td>
                        <button
                            type="button"
                            class="view-btn"
                            data-order-id="${escapeHTML(orderId)}">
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
            String(searchInput?.value || "")
                .trim()
                .toLowerCase();

        const filteredOrders = allPendingOrders.filter(order => {

            const orderId =
                String(getOrderId(order)).toLowerCase();

            const customer =
                getCustomerName(order).toLowerCase();

            const phone =
                getCustomerPhone(order).toLowerCase();

            const email =
                getCustomerEmail(order).toLowerCase();

            return orderId.includes(searchText) ||
                customer.includes(searchText) ||
                phone.includes(searchText) ||
                email.includes(searchText);
        });

        renderOrders(filteredOrders);
    }

    // ==========================================
    // ORDER DETAILS
    // ==========================================

    function showOrderDetails(order) {

        if (!orderDetails || !orderModal) {
            console.error("Order modal elements not found.");
            return;
        }

        const customer = order?.customer || {};
        const items = getItems(order);

        const itemsHTML = items.length

            ? items.map(item => `

                <div class="detail-item">

                    <span>
                        ${escapeHTML(getItemName(item))}
                        × ${escapeHTML(item?.quantity ?? 1)}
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
                    <strong>
                        #${escapeHTML(getOrderId(order))}
                    </strong>
                </div>

                <div class="detail-box">
                    <small>Order Date</small>
                    <strong>
                        ${escapeHTML(formatDate(getOrderDate(order)))}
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
                        ${escapeHTML(getCustomerEmail(order))}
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

            <div class="detail-items">
                ${itemsHTML}
            </div>

            <div class="detail-total">

                <span>Total Amount</span>

                <span>
                    ${escapeHTML(formatCurrency(getOrderAmount(order)))}
                </span>

            </div>
        `;

        orderModal.classList.remove("hidden");
        orderModal.style.display = "flex";
    }

    // ==========================================
    // CLOSE ORDER MODAL
    // ==========================================

    function closeOrderModal() {

        if (!orderModal) {
            return;
        }

        orderModal.classList.add("hidden");
        orderModal.style.display = "none";
    }

    // ==========================================
    // LOAD PENDING ORDERS
    // ==========================================

    async function loadPendingOrders() {

        if (!ordersTableBody) {
            console.error("ordersTableBody element not found.");
            return;
        }

        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-message">
                    Loading pending orders...
                </td>
            </tr>
        `;

        if (refreshBtn) {

            refreshBtn.disabled = true;
            refreshBtn.textContent = "Loading...";
        }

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

            console.log("Admin Orders API Response:", response);

            const orders = getOrderArray(response);

            // Only PENDING and PLACED orders

            allPendingOrders = orders.filter(order => {

                return ["PENDING", "PLACED"].includes(
                    getOrderStatus(order)
                );

            });

            // Newest orders first

            allPendingOrders.sort((a, b) => {

                const dateA = new Date(
                    getOrderDate(a) || 0
                ).getTime();

                const dateB = new Date(
                    getOrderDate(b) || 0
                ).getTime();

                return dateB - dateA;
            });

            updateStatistics(allPendingOrders);

            applySearch();

        } catch (error) {

            console.error(
                "Pending orders loading error:",
                error
            );

            allPendingOrders = [];

            updateStatistics([]);

            ordersTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-message">
                        Unable to load pending orders.
                        <br><br>
                        ${escapeHTML(error?.message || "Please try again.")}
                    </td>
                </tr>
            `;

            showMessage(
                error?.message ||
                "Pending orders load karte waqt error aaya."
            );

        } finally {

            if (refreshBtn) {

                refreshBtn.disabled = false;
                refreshBtn.textContent = "Refresh Orders";
            }
        }
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    // Search orders

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            applySearch
        );
    }

    // Refresh orders

    if (refreshBtn) {

        refreshBtn.addEventListener(
            "click",
            loadPendingOrders
        );
    }

    // View order details

    if (ordersTableBody) {

        ordersTableBody.addEventListener("click", event => {

            const button =
                event.target.closest("[data-order-id]");

            if (!button) {
                return;
            }

            const selectedOrderId =
                button.dataset.orderId;

            const order = allPendingOrders.find(item => {

                return String(getOrderId(item)) ===
                    String(selectedOrderId);

            });

            if (order) {
                showOrderDetails(order);
            }
        });
    }

    // Close modal button

    if (closeModalBtn) {

        closeModalBtn.addEventListener(
            "click",
            closeOrderModal
        );
    }

    // Close modal on outside click

    if (orderModal) {

        orderModal.addEventListener("click", event => {

            if (event.target === orderModal) {
                closeOrderModal();
            }
        });
    }

    // Close modal using Escape key

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeOrderModal();
        }
    });

    // Logout

    if (logoutBtn) {

        logoutBtn.addEventListener("click", () => {

            if (
                typeof ApiService !== "undefined" &&
                typeof ApiService.clearToken === "function"
            ) {

                ApiService.clearToken();
            }

            window.location.href = "../login.html";
        });
    }

    // ==========================================
    // INITIAL LOAD
    // ==========================================

    loadPendingOrders();

});
