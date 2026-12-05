
document.addEventListener("DOMContentLoaded", () => {

    // DOM Elements
    const paymentsTableBody = document.getElementById("paymentsTableBody");

    const totalPayments = document.getElementById("totalPayments");
    const successfulPayments = document.getElementById("successfulPayments");
    const pendingPayments = document.getElementById("pendingPayments");
    const failedPayments = document.getElementById("failedPayments");

    const searchInput = document.getElementById("searchPayment");
    const statusFilter = document.getElementById("statusFilter");
    const methodFilter = document.getElementById("methodFilter");

    const refreshBtn = document.getElementById("refreshBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    const paymentModal = document.getElementById("paymentModal");
    const paymentDetails = document.getElementById("paymentDetails");
    const closeModalBtn = document.getElementById("closeModalBtn");

    let allPayments = [];

    // Escape HTML
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // Format currency
    function formatCurrency(value) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(value ?? 0));
    }

    // Format date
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

    // Get array from response
    function getPaymentArray(response) {
        if (Array.isArray(response)) {
            return response;
        }

        if (Array.isArray(response?.data)) {
            return response.data;
        }

        if (Array.isArray(response?.content)) {
            return response.content;
        }

        return [];
    }

    // Payment status
    function getStatus(payment) {
        return String(payment?.paymentStatus || "UNKNOWN").toUpperCase();
    }

    // Status CSS
    function getStatusClass(status) {
        const classes = {
            PAID: "status-paid",
            PENDING: "status-pending",
            FAILED: "status-failed"
        };

        return classes[status] || "status-default";
    }

    // Payment method
    function getMethod(payment) {
        return String(payment?.paymentMethod || "UNKNOWN").toUpperCase();
    }

    // Update statistics
    function updateStatistics(payments) {

        totalPayments.textContent = payments.length;

        successfulPayments.textContent = payments.filter(
            payment => getStatus(payment) === "PAID"
        ).length;

        pendingPayments.textContent = payments.filter(
            payment => getStatus(payment) === "PENDING"
        ).length;

        failedPayments.textContent = payments.filter(
            payment => getStatus(payment) === "FAILED"
        ).length;
    }

    // Render payments
    function renderPayments(payments) {

        if (!payments.length) {
            paymentsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-message">
                        No payments found.
                    </td>
                </tr>
            `;
            return;
        }

        paymentsTableBody.innerHTML = payments.map(payment => {

            const status = getStatus(payment);
            const method = getMethod(payment);

            return `
                <tr>

                    <td class="payment-id">
                        #${escapeHTML(payment.id ?? "—")}
                    </td>

                    <td>
                        #${escapeHTML(payment.orderId ?? "—")}
                    </td>

                    <td>
                        ${escapeHTML(formatDate(payment.createdAt))}
                    </td>

                    <td>
                        <span class="method-badge">
                            ${escapeHTML(method)}
                        </span>
                    </td>

                    <td class="amount">
                        ${escapeHTML(formatCurrency(payment.totalAmount))}
                    </td>

                    <td>
                        <span class="status-badge ${getStatusClass(status)}">
                            ${escapeHTML(status)}
                        </span>
                    </td>

                    <td>
                        <button
                            class="view-btn"
                            data-payment-id="${escapeHTML(payment.id)}">
                            View Details
                        </button>
                    </td>

                </tr>
            `;

        }).join("");
    }

    // Search and filters
    function applyFilters() {

        const searchText = searchInput.value.trim().toLowerCase();

        const selectedStatus = statusFilter.value.toUpperCase();
        const selectedMethod = methodFilter.value.toUpperCase();

        const filteredPayments = allPayments.filter(payment => {

            const paymentId = String(payment.id ?? "").toLowerCase();
            const orderId = String(payment.orderId ?? "").toLowerCase();

            const matchesSearch =
                !searchText ||
                paymentId.includes(searchText) ||
                orderId.includes(searchText);

            const matchesStatus =
                !selectedStatus ||
                getStatus(payment) === selectedStatus;

            const matchesMethod =
                !selectedMethod ||
                getMethod(payment) === selectedMethod;

            return matchesSearch && matchesStatus && matchesMethod;
        });

        renderPayments(filteredPayments);
    }

    // Payment details
    function showPaymentDetails(payment) {

        paymentDetails.innerHTML = `

            <div class="payment-details-grid">

                <div class="detail-box">
                    <small>Payment ID</small>
                    <strong>#${escapeHTML(payment.id ?? "—")}</strong>
                </div>

                <div class="detail-box">
                    <small>Order ID</small>
                    <strong>#${escapeHTML(payment.orderId ?? "—")}</strong>
                </div>

                <div class="detail-box">
                    <small>Payment Method</small>
                    <strong>${escapeHTML(getMethod(payment))}</strong>
                </div>

                <div class="detail-box">
                    <small>Payment Status</small>
                    <strong>${escapeHTML(getStatus(payment))}</strong>
                </div>

                <div class="detail-box">
                    <small>Payment Date</small>
                    <strong>${escapeHTML(formatDate(payment.createdAt))}</strong>
                </div>

                <div class="detail-box">
                    <small>Amount</small>
                    <strong>${escapeHTML(formatCurrency(payment.totalAmount))}</strong>
                </div>

                <div class="detail-box">
                    <small>Razorpay Order ID</small>
                    <strong>${escapeHTML(payment.razorpayOrderId || "—")}</strong>
                </div>

                <div class="detail-box">
                    <small>Razorpay Payment ID</small>
                    <strong>${escapeHTML(payment.razorpayPaymentId || "—")}</strong>
                </div>

            </div>

            <div class="modal-amount">
                <span>Total Amount</span>
                <span>${escapeHTML(formatCurrency(payment.totalAmount))}</span>
            </div>
        `;

        paymentModal.classList.remove("hidden");
    }

    // Load payments from backend
    async function loadPayments() {

        paymentsTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-message">
                    Loading payments...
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

            const response = await ApiService.get("/api/admin/payments");

            allPayments = getPaymentArray(response);

            updateStatistics(allPayments);
            applyFilters();

        } catch (error) {

            console.error("Payments loading error:", error);

            paymentsTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-message">
                        Could not load payments.
                        <br><br>
                        ${escapeHTML(error.message || "Unknown error")}
                    </td>
                </tr>
            `;

            updateStatistics([]);

        } finally {

            refreshBtn.disabled = false;
            refreshBtn.textContent = "Refresh Payments";
        }
    }

    // Event listeners
    searchInput.addEventListener("input", applyFilters);
    statusFilter.addEventListener("change", applyFilters);
    methodFilter.addEventListener("change", applyFilters);

    refreshBtn.addEventListener("click", loadPayments);

    // View payment details
    paymentsTableBody.addEventListener("click", event => {

        const button = event.target.closest("[data-payment-id]");

        if (!button) return;

        const payment = allPayments.find(item =>
            String(item.id) === button.dataset.paymentId
        );

        if (payment) {
            showPaymentDetails(payment);
        }
    });

    // Close modal
    closeModalBtn.addEventListener("click", () => {
        paymentModal.classList.add("hidden");
    });

    paymentModal.addEventListener("click", event => {

        if (event.target === paymentModal) {
            paymentModal.classList.add("hidden");
        }
    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            paymentModal.classList.add("hidden");
        }
    });

    // Logout
    logoutBtn.addEventListener("click", () => {

        ApiService.clearToken();

        window.location.href = "../login.html";
    });

    // Initial load
    loadPayments();

});
