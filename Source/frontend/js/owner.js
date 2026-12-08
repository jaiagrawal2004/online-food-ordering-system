
/* =====================================================
   FOODIEHUB - RESTAURANT OWNER DASHBOARD
   Backend: Spring Boot
   Base URL: http://localhost:5454
===================================================== */

document.addEventListener("DOMContentLoaded", () => {
    initializeOwnerDashboard();
});

const OWNER_API = {
    orders: "/api/owner/orders",

    updateOrderStatus: (orderId, status) =>
        `/api/owner/orders/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(status)}`
};

let ownerOrders = [];

/* ================= INITIALIZATION ================= */

function initializeOwnerDashboard() {
    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (
        role &&
        role !== "ROLE_RESTAURANT_OWNER" &&
        role !== "ROLE_ADMIN"
    ) {
        window.location.href = "../login.html";
        return;
    }

    initializeSidebar();
    initializeLogout();
    initializeRestaurantStatus();
    loadOwnerDashboard();
}

/* ================= SIDEBAR ================= */

function initializeSidebar() {
    const menuButton = document.getElementById("menuButton");
    const sidebar = document.getElementById("ownerSidebar");

    if (menuButton && sidebar) {
        menuButton.addEventListener("click", () => {
            sidebar.classList.toggle("show");
        });
    }
}

/* ================= LOGOUT ================= */

function initializeLogout() {
    const logoutButton = document.getElementById("logoutButton");

    if (!logoutButton) return;

    logoutButton.addEventListener("click", () => {
        if (typeof ApiService !== "undefined") {
            ApiService.clearToken();
        } else {
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("role");
        }

        window.location.href = "../login.html";
    });
}

/* ================= RESTAURANT STATUS ================= */

function initializeRestaurantStatus() {
    const statusCheckbox = document.getElementById("restaurantStatus");
    const statusMessage = document.getElementById("statusMessage");

    if (!statusCheckbox || !statusMessage) return;

    statusCheckbox.addEventListener("change", () => {
        statusMessage.textContent =
            "Restaurant availability API is not connected yet.";

        // UI-only toggle. No backend update is performed.
    });
}

/* ================= LOAD DASHBOARD ================= */

async function loadOwnerDashboard() {
    try {
        showDashboardMessage("Loading dashboard...");

        const response = await ApiService.get(OWNER_API.orders);

        ownerOrders = extractOrders(response);

        updateDashboardStatistics(ownerOrders);
        renderRecentOrders(ownerOrders);

        console.log("Owner orders loaded:", ownerOrders);

    } catch (error) {
        console.error("Owner dashboard error:", error);

        showDashboardMessage(
            "Unable to load orders. Check backend and API response."
        );
    }
}

/* ================= EXTRACT ORDERS ================= */

function extractOrders(response) {
    if (Array.isArray(response)) {
        return response;
    }

    if (!response || typeof response !== "object") {
        return [];
    }

    if (Array.isArray(response.content)) {
        return response.content;
    }

    if (Array.isArray(response.orders)) {
        return response.orders;
    }

    if (Array.isArray(response.data)) {
        return response.data;
    }

    if (Array.isArray(response.result)) {
        return response.result;
    }

    return [];
}

/* ================= DASHBOARD STATISTICS ================= */

function updateDashboardStatistics(orders) {
    const totalOrders = orders.length;

    const pendingOrders = orders.filter(order => {
        const status = getOrderStatus(order);

        return [
            "PENDING",
            "PLACED"
        ].includes(status);
    }).length;

    const totalEarnings = orders
        .filter(order => {
            const status = getOrderStatus(order);

            return ![
                "REJECTED",
                "CANCELLED"
            ].includes(status);
        })
        .reduce((total, order) => {
            return total + getOrderAmount(order);
        }, 0);

    setText("totalOrders", totalOrders);
    setText("pendingOrders", pendingOrders);
    setText("totalEarnings", formatCurrency(totalEarnings));

    // Food count requires a confirmed food-list API.
    setText("totalFoods", "--");
}

/* ================= RECENT ORDERS ================= */

function renderRecentOrders(orders) {
    const tableBody = document.getElementById("recentOrders");

    if (!tableBody) return;

    if (!orders || orders.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-table">
                    No orders found.
                </td>
            </tr>
        `;
        return;
    }

    const recentOrders = [...orders]
        .sort((a, b) => {
            return getOrderDate(b) - getOrderDate(a);
        })
        .slice(0, 5);

    tableBody.innerHTML = recentOrders.map(order => {
        const id = getOrderId(order);
        const customer = getCustomerName(order);
        const amount = getOrderAmount(order);
        const status = getOrderStatus(order);

        return `
            <tr>
                <td>#${escapeHTML(id)}</td>
                <td>${escapeHTML(customer)}</td>
                <td>${formatCurrency(amount)}</td>
                <td>
                    <span class="order-status ${getStatusClass(status)}">
                        ${escapeHTML(status || "UNKNOWN")}
                    </span>
                </td>
            </tr>
        `;
    }).join("");
}

/* ================= ORDER HELPERS ================= */

function getOrderId(order) {
    return order.id ?? order.orderId ?? "N/A";
}

function getOrderStatus(order) {
    return String(
        order.orderStatus ??
        order.status ??
        "UNKNOWN"
    ).toUpperCase();
}

function getCustomerName(order) {
    return (
        order.customer?.fullName ||
        order.customer?.name ||
        order.user?.fullName ||
        order.user?.name ||
        "Customer"
    );
}

function getOrderAmount(order) {
    const amount =
        order.totalPrice ??
        order.totalAmount ??
        order.grandTotal ??
        order.total ??
        0;

    const parsed = Number(amount);

    return Number.isFinite(parsed) ? parsed : 0;
}

function getOrderDate(order) {
    const date = order.createdAt || order.orderDate || null;

    if (!date) return 0;

    const parsed = new Date(date).getTime();

    return Number.isFinite(parsed) ? parsed : 0;
}

/* ================= STATUS CLASS ================= */

function getStatusClass(status) {
    const normalized = String(status).toUpperCase();

    if (normalized === "CONFIRMED" || normalized === "ACCEPTED") {
        return "status-accepted";
    }

    if (normalized === "REJECTED" || normalized === "CANCELLED") {
        return "status-rejected";
    }

    if (
        normalized === "PENDING" ||
        normalized === "PLACED"
    ) {
        return "status-pending";
    }

    if (
        normalized === "PREPARING" ||
        normalized === "READY_FOR_PICKUP"
    ) {
        return "status-processing";
    }

    return "status-default";
}

/* ================= ORDER STATUS UPDATE ================= */

async function updateOwnerOrderStatus(orderId, status) {
    const allowedStatuses = [
        "CONFIRMED",
        "REJECTED",
        "PREPARING",
        "READY_FOR_PICKUP"
    ];

    if (!allowedStatuses.includes(status)) {
        alert("Invalid order status.");
        return;
    }

    const confirmed = window.confirm(
        `Are you sure you want to update order #${orderId} to ${status}?`
    );

    if (!confirmed) return;

    try {
        await ApiService.put(
            OWNER_API.updateOrderStatus(orderId, status),
            {}
        );

        alert("Order status updated successfully!");

        await loadOwnerDashboard();

    } catch (error) {
        console.error("Order status update error:", error);

        alert(
            "Unable to update order status. Please check backend logs."
        );
    }
}

/* ================= UTILITIES ================= */

function setText(elementId, value) {
    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = value;
    }
}

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);
}

function escapeHTML(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function showDashboardMessage(message) {
    const tableBody = document.getElementById("recentOrders");

    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr>
            <td colspan="4" class="empty-table">
                ${escapeHTML(message)}
            </td>
        </tr>
    `;
}
