
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // DOM ELEMENTS
    // ==========================================

    const totalOrdersEl = document.getElementById("totalOrders");
    const totalRevenueEl = document.getElementById("totalRevenue");
    const pendingOrdersEl = document.getElementById("pendingOrders");
    const completedOrdersEl = document.getElementById("completedOrders");
    const cancelledOrdersEl = document.getElementById("cancelledOrders");
    const averageOrderValueEl = document.getElementById("averageOrderValue");

    const statusPendingEl = document.getElementById("statusPending");
    const statusProcessingEl = document.getElementById("statusProcessing");
    const statusCompletedEl = document.getElementById("statusCompleted");
    const statusCancelledEl = document.getElementById("statusCancelled");

    const ordersTableBody = document.getElementById("ordersTableBody");
    const paymentsTableBody = document.getElementById("paymentsTableBody");

    const startDateInput = document.getElementById("startDate");
    const endDateInput = document.getElementById("endDate");
    const applyFilterBtn = document.getElementById("applyFilterBtn");
    const resetFilterBtn = document.getElementById("resetFilterBtn");
    const refreshBtn = document.getElementById("refreshBtn");
    const exportBtn = document.getElementById("exportBtn");
    const searchInput = document.getElementById("searchOrder");
    const logoutBtn = document.getElementById("logoutBtn");

    const chart = document.getElementById("revenueChart");
    const chartEmpty = document.getElementById("chartEmpty");

    // ==========================================
    // DATA
    // ==========================================

    let allOrders = [];
    let allPayments = [];

    let filteredOrders = [];
    let filteredPayments = [];

    // ==========================================
    // HELPERS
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
        }).format(Number(value) || 0);
    }

    function formatDate(value) {

        if (!value) return "N/A";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "N/A"
            : date.toLocaleDateString("en-IN");
    }

    function getArray(response) {

        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        if (Array.isArray(response?.content)) return response.content;
        if (Array.isArray(response?.orders)) return response.orders;
        if (Array.isArray(response?.payments)) return response.payments;
        if (Array.isArray(response?.data?.content)) return response.data.content;

        return [];
    }

    function getOrderId(order) {
        return order?.id ?? order?.orderId ?? "N/A";
    }

    function getOrderStatus(order) {

        return String(
            order?.orderStatus || order?.status || "UNKNOWN"
        ).toUpperCase();
    }

    function getPaymentStatus(payment) {

        return String(
            payment?.paymentStatus ||
            payment?.status ||
            "UNKNOWN"
        ).toUpperCase();
    }

    function getOrderAmount(order) {

        return Number(
            order?.totalAmount ??
            order?.totalPrice ??
            0
        ) || 0;
    }

    function getPaymentAmount(payment) {

        return Number(
            payment?.totalAmount ??
            payment?.amount ??
            0
        ) || 0;
    }

    function getOrderDate(order) {

        return order?.createdAt ||
            order?.orderDate ||
            order?.createdDate ||
            null;
    }

    function getPaymentDate(payment) {

        return payment?.createdAt ||
            payment?.paymentDate ||
            null;
    }

    function getCustomerName(order) {

        return order?.customer?.fullName ||
            order?.customer?.name ||
            order?.customer?.email ||
            order?.customerName ||
            "Customer";
    }

    function getItemCount(order) {

        if (order?.totalItem != null) {
            return Number(order.totalItem) || 0;
        }

        if (!Array.isArray(order?.items)) {
            return 0;
        }

        return order.items.reduce((total, item) => {

            return total + Number(item?.quantity || 1);

        }, 0);
    }

    function isSuccessfulPayment(payment) {

        return [
            "PAID",
            "SUCCESS",
            "SUCCESSFUL",
            "COMPLETED"
        ].includes(getPaymentStatus(payment));
    }

    function isPendingStatus(status) {
        return ["PENDING", "PLACED"].includes(status);
    }

    function isProcessingStatus(status) {
        return [
            "CONFIRMED",
            "PROCESSING",
            "PREPARING",
            "OUT_FOR_DELIVERY"
        ].includes(status);
    }

    function isCompletedStatus(status) {
        return [
            "DELIVERED",
            "COMPLETED"
        ].includes(status);
    }

    function isCancelledStatus(status) {
        return [
            "CANCELLED",
            "REJECTED"
        ].includes(status);
    }

    function isInDateRange(value) {

        if (!value) return false;

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return false;

        const startValue = startDateInput?.value;
        const endValue = endDateInput?.value;

        if (startValue) {
            const start = new Date(startValue + "T00:00:00");

            if (date < start) return false;
        }

        if (endValue) {
            const end = new Date(endValue + "T23:59:59.999");

            if (date > end) return false;
        }

        return true;
    }

    // ==========================================
    // MESSAGE
    // ==========================================

    function showMessage(message, type = "error") {

        const box = document.getElementById("pageMessage");

        if (!box) return;

        box.textContent = message;
        box.className = "message " + type;
    }

    // ==========================================
    // STATISTICS
    // ==========================================

    function updateStatistics() {

        const totalOrders = filteredOrders.length;

        const pending = filteredOrders.filter(order =>
            isPendingStatus(getOrderStatus(order))
        ).length;

        const processing = filteredOrders.filter(order =>
            isProcessingStatus(getOrderStatus(order))
        ).length;

        const completed = filteredOrders.filter(order =>
            isCompletedStatus(getOrderStatus(order))
        ).length;

        const cancelled = filteredOrders.filter(order =>
            isCancelledStatus(getOrderStatus(order))
        ).length;

        const revenue = filteredPayments
            .filter(isSuccessfulPayment)
            .reduce((sum, payment) => {
                return sum + getPaymentAmount(payment);
            }, 0);

        const average = totalOrders > 0
            ? filteredOrders.reduce((sum, order) => {
                return sum + getOrderAmount(order);
            }, 0) / totalOrders
            : 0;

        totalOrdersEl.textContent = totalOrders;
        totalRevenueEl.textContent = formatCurrency(revenue);
        pendingOrdersEl.textContent = pending;
        completedOrdersEl.textContent = completed;
        cancelledOrdersEl.textContent = cancelled;
        averageOrderValueEl.textContent = formatCurrency(average);

        statusPendingEl.textContent = pending;
        statusProcessingEl.textContent = processing;
        statusCompletedEl.textContent = completed;
        statusCancelledEl.textContent = cancelled;
    }

    // ==========================================
    // ORDER REPORT TABLE
    // ==========================================

    function renderOrders(orders) {

        if (!ordersTableBody) return;

        if (!orders.length) {

            ordersTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-message">
                        No orders found.
                    </td>
                </tr>
            `;

            return;
        }

        ordersTableBody.innerHTML = orders.map(order => {

            const status = getOrderStatus(order);

            return `
                <tr>
                    <td>#${escapeHTML(getOrderId(order))}</td>

                    <td>${escapeHTML(getCustomerName(order))}</td>

                    <td>${escapeHTML(formatDate(getOrderDate(order)))}</td>

                    <td>${escapeHTML(getItemCount(order))}</td>

                    <td>${escapeHTML(formatCurrency(getOrderAmount(order)))}</td>

                    <td>
                        <span class="status-badge ${escapeHTML(status.toLowerCase())}">
                            ${escapeHTML(status)}
                        </span>
                    </td>
                </tr>
            `;

        }).join("");
    }

    // ==========================================
    // PAYMENT REPORT TABLE
    // ==========================================

    function renderPayments(payments) {

        if (!paymentsTableBody) return;

        if (!payments.length) {

            paymentsTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-message">
                        No payments found.
                    </td>
                </tr>
            `;

            return;
        }

        paymentsTableBody.innerHTML = payments.map(payment => {

            const status = getPaymentStatus(payment);

            return `
                <tr>
                    <td>#${escapeHTML(payment.id ?? "N/A")}</td>

                    <td>#${escapeHTML(payment.orderId ?? "N/A")}</td>

                    <td>${escapeHTML(payment.paymentMethod || "N/A")}</td>

                    <td>${escapeHTML(formatCurrency(getPaymentAmount(payment)))}</td>

                    <td>
                        <span class="status-badge ${escapeHTML(status.toLowerCase())}">
                            ${escapeHTML(status)}
                        </span>
                    </td>

                    <td>${escapeHTML(formatDate(getPaymentDate(payment)))}</td>
                </tr>
            `;

        }).join("");
    }

    // ==========================================
    // MONTHLY REVENUE CHART
    // ==========================================

    function drawRevenueChart() {

        if (!chart) return;

        const context = chart.getContext("2d");

        if (!context) return;

        const rect = chart.getBoundingClientRect();
        const width = Math.max(rect.width, 300);
        const height = Math.max(rect.height, 200);

        const pixelRatio = window.devicePixelRatio || 1;

        chart.width = width * pixelRatio;
        chart.height = height * pixelRatio;

        context.setTransform(
            pixelRatio, 0, 0, pixelRatio, 0, 0
        );

        context.clearRect(0, 0, width, height);

        const monthlyRevenue = new Map();

        filteredPayments
            .filter(isSuccessfulPayment)
            .forEach(payment => {

                const dateValue = getPaymentDate(payment);

                if (!dateValue) return;

                const date = new Date(dateValue);

                if (Number.isNaN(date.getTime())) return;

                const key =
                    date.getFullYear() + "-" +
                    String(date.getMonth() + 1).padStart(2, "0");

                monthlyRevenue.set(
                    key,
                    (monthlyRevenue.get(key) || 0) +
                    getPaymentAmount(payment)
                );
            });

        const entries = [...monthlyRevenue.entries()]
            .sort((a, b) => a[0].localeCompare(b[0]))
            .slice(-6);

        if (chartEmpty) {
            chartEmpty.classList.toggle("hidden", entries.length > 0);
        }

        if (!entries.length) return;

        const padding = {
            left: 65,
            right: 20,
            top: 25,
            bottom: 45
        };

        const chartWidth =
            width - padding.left - padding.right;

        const chartHeight =
            height - padding.top - padding.bottom;

        const maxValue = Math.max(
            ...entries.map(item => item[1]),
            1
        );

        const barWidth =
            Math.min(45, chartWidth / entries.length * 0.55);

        // Horizontal grid lines

        for (let i = 0; i <= 4; i++) {

            const y = padding.top +
                chartHeight - (chartHeight * i / 4);

            context.beginPath();
            context.moveTo(padding.left, y);
            context.lineTo(width - padding.right, y);

            context.strokeStyle = "#e8e8e8";
            context.stroke();

            const value = maxValue * i / 4;

            context.fillStyle = "#777";
            context.font = "11px Arial";
            context.textAlign = "right";

            context.fillText(
                Math.round(value).toLocaleString("en-IN"),
                padding.left - 8,
                y + 4
            );
        }

        entries.forEach((entry, index) => {

            const x = padding.left +
                chartWidth * (index + 0.5) / entries.length;

            const barHeight =
                (entry[1] / maxValue) * chartHeight;

            const y =
                padding.top + chartHeight - barHeight;

            context.fillStyle = "#ff7043";

            context.fillRect(
                x - barWidth / 2,
                y,
                barWidth,
                barHeight
            );

            const monthDate = new Date(
                Number(entry[0].slice(0, 4)),
                Number(entry[0].slice(5, 7)) - 1
            );

            context.fillStyle = "#555";
            context.font = "12px Arial";
            context.textAlign = "center";

            context.fillText(
                monthDate.toLocaleString("en-IN", {
                    month: "short",
                    year: "2-digit"
                }),
                x,
                height - 15
            );
        });
    }

    // ==========================================
    // FILTER
    // ==========================================

    function applyFilters() {

        const start = startDateInput?.value;
        const end = endDateInput?.value;

        if (start && end && start > end) {

            showMessage(
                "From Date cannot be after To Date."
            );

            return;
        }

        filteredOrders = allOrders.filter(order =>
            isInDateRange(getOrderDate(order))
        );

        filteredPayments = allPayments.filter(payment =>
            isInDateRange(getPaymentDate(payment))
        );

        updateStatistics();
        renderOrders(filteredOrders);
        renderPayments(filteredPayments);
        drawRevenueChart();

        if (document.getElementById("pageMessage")) {
            document.getElementById("pageMessage").className =
                "message hidden";
        }
    }

    // ==========================================
    // SEARCH ORDERS
    // ==========================================

    function searchOrders() {

        const query =
            String(searchInput?.value || "")
                .trim()
                .toLowerCase();

        const result = filteredOrders.filter(order => {

            const id = String(getOrderId(order)).toLowerCase();

            const customer =
                getCustomerName(order).toLowerCase();

            return id.includes(query) ||
                customer.includes(query);
        });

        renderOrders(result);
    }

    // ==========================================
    // LOAD REPORT DATA
    // ==========================================

    async function loadReports() {

        if (
            typeof ApiService === "undefined" ||
            typeof ApiService.get !== "function"
        ) {

            showMessage("ApiService not found. Check api.js.");
            return;
        }

        if (refreshBtn) {
            refreshBtn.disabled = true;
            refreshBtn.textContent = "Loading...";
        }

        if (ordersTableBody) {
            ordersTableBody.innerHTML = `
                <tr>
                    <td colspan="6">Loading orders...</td>
                </tr>
            `;
        }

        if (paymentsTableBody) {
            paymentsTableBody.innerHTML = `
                <tr>
                    <td colspan="6">Loading payments...</td>
                </tr>
            `;
        }

        try {

            const results = await Promise.allSettled([

                ApiService.get("/api/admin/orders"),

                ApiService.get("/api/admin/payments")

            ]);

            const orderResult = results[0];
            const paymentResult = results[1];

            if (orderResult.status === "fulfilled") {

                allOrders = getArray(orderResult.value);

            } else {

                allOrders = [];

                console.error(
                    "Orders API error:",
                    orderResult.reason
                );
            }

            if (paymentResult.status === "fulfilled") {

                allPayments = getArray(paymentResult.value);

            } else {

                allPayments = [];

                console.error(
                    "Payments API error:",
                    paymentResult.reason
                );
            }

            if (
                orderResult.status === "rejected" ||
                paymentResult.status === "rejected"
            ) {

                showMessage(
                    "Some report data could not be loaded. Check Console and API permissions."
                );
            }

            applyFilters();

        } catch (error) {

            console.error("Reports loading error:", error);

            showMessage(
                error?.message || "Unable to load reports."
            );

        } finally {

            if (refreshBtn) {
                refreshBtn.disabled = false;
                refreshBtn.textContent = "Refresh";
            }
        }
    }

    // ==========================================
    // EXPORT CSV
    // ==========================================

    function exportCSV() {

        const rows = [];

        rows.push([
            "Report Type",
            "ID",
            "Customer / Method",
            "Date",
            "Items",
            "Amount",
            "Status"
        ]);

        filteredOrders.forEach(order => {

            rows.push([
                "Order",
                getOrderId(order),
                getCustomerName(order),
                formatDate(getOrderDate(order)),
                getItemCount(order),
                getOrderAmount(order),
                getOrderStatus(order)
            ]);
        });

        filteredPayments.forEach(payment => {

            rows.push([
                "Payment",
                payment.id ?? "",
                payment.paymentMethod ?? "",
                formatDate(getPaymentDate(payment)),
                "",
                getPaymentAmount(payment),
                getPaymentStatus(payment)
            ]);
        });

        const csv = rows.map(row => {

            return row.map(value => {

                const safeValue = String(value ?? "")
                    .replace(/"/g, '""');

                return `"${safeValue}"`;

            }).join(",");

        }).join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "foodiehub-admin-report.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

        showMessage(
            "Report CSV downloaded successfully.",
            "success"
        );
    }

    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    applyFilterBtn?.addEventListener(
        "click",
        applyFilters
    );

    resetFilterBtn?.addEventListener("click", () => {

        startDateInput.value = "";
        endDateInput.value = "";

        applyFilters();
    });

    refreshBtn?.addEventListener(
        "click",
        loadReports
    );

    exportBtn?.addEventListener(
        "click",
        exportCSV
    );

    searchInput?.addEventListener(
        "input",
        searchOrders
    );

    logoutBtn?.addEventListener("click", () => {

        if (
            typeof ApiService !== "undefined" &&
            typeof ApiService.clearToken === "function"
        ) {
            ApiService.clearToken();
        }

        window.location.href = "../login.html";
    });

    window.addEventListener("resize", drawRevenueChart);

    // ==========================================
    // INITIAL LOAD
    // ==========================================

    loadReports();

});
