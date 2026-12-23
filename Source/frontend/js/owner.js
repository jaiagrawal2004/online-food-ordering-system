
/* =====================================================
   FOODIEHUB - RESTAURANT OWNER DASHBOARD
   Backend: Spring Boot
   Base URL: http://localhost:5454
===================================================== */

const OWNER_API = {
    orders: "/api/owner/orders",

    updateOrderStatus: (orderId, status) =>
        `/api/owner/orders/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(status)}`
};

let ownerOrders = [];
let dashboardLoading = false;

/* ================= INITIALIZATION ================= */

document.addEventListener("DOMContentLoaded", () => {
    initializeOwnerDashboard();
});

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

    initializeTheme();
    initializeSidebar();
    initializeLogout();
    initializeProfileDropdown();
    initializeNotificationDropdown();
    initializeRefresh();
    initializeRestaurantStatus();

    loadOwnerDashboard();
}

/* ================= THEME ================= */

function initializeTheme() {
    let savedTheme = localStorage.getItem("foodiehub-theme");

    if (!["light", "dark"].includes(savedTheme)) {
        savedTheme = "light";
    }

    applyTheme(savedTheme);

    const themeButton = document.getElementById("themeToggle");

    if (!themeButton) return;

    updateThemeButton(themeButton, savedTheme);

    themeButton.addEventListener("click", () => {
        const currentTheme =
            document.documentElement.getAttribute("data-theme") || "light";

        const newTheme = currentTheme === "dark" ? "light" : "dark";

        applyTheme(newTheme);
        updateThemeButton(themeButton, newTheme);

        localStorage.setItem("foodiehub-theme", newTheme);
    });
}

function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
}

function updateThemeButton(button, theme) {
    button.textContent = theme === "dark" ? "☀️" : "🌙";

    button.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
    );

    button.setAttribute(
        "title",
        theme === "dark" ? "Light mode" : "Dark mode"
    );
}

/* ================= SIDEBAR ================= */

function initializeSidebar() {
    const menuButton = document.getElementById("menuButton");
    const sidebar = document.getElementById("ownerSidebar");
    const collapseButton = document.getElementById("sidebarCollapseButton");

    if (menuButton && sidebar) {
        menuButton.addEventListener("click", (event) => {
            event.stopPropagation();

            sidebar.classList.toggle("show");
        });
    }

    if (collapseButton) {
        collapseButton.addEventListener("click", () => {
            if (window.innerWidth <= 700) return;

            document.body.classList.toggle("sidebar-collapsed");

            const collapsed =
                document.body.classList.contains("sidebar-collapsed");

            localStorage.setItem(
                "foodiehub-sidebar-collapsed",
                String(collapsed)
            );
        });
    }

    const savedCollapsed =
        localStorage.getItem("foodiehub-sidebar-collapsed") === "true";

    if (savedCollapsed && window.innerWidth > 700) {
        document.body.classList.add("sidebar-collapsed");
    }

    document.addEventListener("click", (event) => {
        if (
            window.innerWidth <= 700 &&
            sidebar &&
            menuButton &&
            !sidebar.contains(event.target) &&
            !menuButton.contains(event.target)
        ) {
            sidebar.classList.remove("show");
        }
    });

    if (sidebar) {
        sidebar.querySelectorAll(".sidebar-link").forEach(link => {
            link.addEventListener("click", () => {
                if (window.innerWidth <= 700) {
                    sidebar.classList.remove("show");
                }
            });
        });
    }

    window.addEventListener("resize", () => {
        if (window.innerWidth > 700 && sidebar) {
            sidebar.classList.remove("show");

            const saved =
                localStorage.getItem("foodiehub-sidebar-collapsed") === "true";

            document.body.classList.toggle("sidebar-collapsed", saved);
        }
    });
}

/* ================= LOGOUT ================= */

function initializeLogout() {
    const logoutButtons = [
        document.getElementById("logoutButton"),
        document.getElementById("profileLogoutButton")
    ].filter(Boolean);

    logoutButtons.forEach(button => {
        button.addEventListener("click", () => {
            const confirmed = window.confirm(
                "Are you sure you want to logout?"
            );

            if (!confirmed) return;

            if (
                typeof ApiService !== "undefined" &&
                typeof ApiService.clearToken === "function"
            ) {
                ApiService.clearToken();
            }

            sessionStorage.removeItem("token");
            sessionStorage.removeItem("role");

            window.location.href = "../login.html";
        });
    });
}

/* ================= PROFILE DROPDOWN ================= */

function initializeProfileDropdown() {
    const profileButton = document.getElementById("profileButton");
    const profileDropdown = document.querySelector(".profile-dropdown");

    if (!profileButton || !profileDropdown) return;

    profileButton.setAttribute("aria-expanded", "false");

    profileButton.addEventListener("click", (event) => {
        event.stopPropagation();

        const isOpen = profileDropdown.classList.toggle("show");

        profileButton.setAttribute("aria-expanded", String(isOpen));

        closeNotificationDropdown();
    });

    document.addEventListener("click", (event) => {
        if (
            !profileDropdown.contains(event.target) &&
            !profileButton.contains(event.target)
        ) {
            profileDropdown.classList.remove("show");
            profileButton.setAttribute("aria-expanded", "false");
        }
    });
}

/* ================= NOTIFICATIONS ================= */

function initializeNotificationDropdown() {
    const notificationButton =
        document.getElementById("notificationButton");

    const notificationDropdown =
        document.querySelector(".notification-dropdown");

    if (!notificationButton || !notificationDropdown) return;

    notificationButton.setAttribute("aria-expanded", "false");

    notificationButton.addEventListener("click", (event) => {
        event.stopPropagation();

        const isOpen = notificationDropdown.classList.toggle("show");

        notificationButton.setAttribute("aria-expanded", String(isOpen));

        closeProfileDropdown();
    });

    document.addEventListener("click", (event) => {
        if (
            !notificationDropdown.contains(event.target) &&
            !notificationButton.contains(event.target)
        ) {
            notificationDropdown.classList.remove("show");
            notificationButton.setAttribute("aria-expanded", "false");
        }
    });
}

function closeProfileDropdown() {
    const dropdown = document.querySelector(".profile-dropdown");
    const button = document.getElementById("profileButton");

    if (dropdown) dropdown.classList.remove("show");

    if (button) button.setAttribute("aria-expanded", "false");
}

function closeNotificationDropdown() {
    const dropdown = document.querySelector(".notification-dropdown");
    const button = document.getElementById("notificationButton");

    if (dropdown) dropdown.classList.remove("show");

    if (button) button.setAttribute("aria-expanded", "false");
}

/* ================= REFRESH ================= */

function initializeRefresh() {
    const refreshButton = document.getElementById("refreshButton");

    if (!refreshButton) return;

    refreshButton.addEventListener("click", async () => {
        if (dashboardLoading) return;

        refreshButton.disabled = true;
        refreshButton.classList.add("is-loading");

        try {
            await loadOwnerDashboard();
        } finally {
            refreshButton.disabled = false;
            refreshButton.classList.remove("is-loading");
        }
    });
}

/* ================= RESTAURANT STATUS ================= */

function initializeRestaurantStatus() {
    const statusCheckbox = document.getElementById("restaurantStatus");
    const statusMessage = document.getElementById("statusMessage");

    if (!statusCheckbox || !statusMessage) return;

    statusCheckbox.addEventListener("change", () => {
        statusMessage.textContent =
            "Display toggle only. Backend availability update is not connected.";

        statusMessage.classList.remove("success", "error");
    });
}

/* ================= LOAD DASHBOARD ================= */

async function loadOwnerDashboard() {
    if (dashboardLoading) return;

    dashboardLoading = true;

    try {
        showDashboardMessage("Loading dashboard...", "loading");

        if (
            typeof ApiService === "undefined" ||
            typeof ApiService.get !== "function"
        ) {
            throw new Error(
                "ApiService is not available. Please check api.js."
            );
        }

        const response = await ApiService.get(OWNER_API.orders);

        ownerOrders = extractOrders(response);

        updateDashboardStatistics(ownerOrders);
        renderRecentOrders(ownerOrders);

        console.log("Owner orders loaded:", ownerOrders);

    } catch (error) {
        console.error("Owner dashboard error:", error);

        showDashboardMessage(
            error.message || "Unable to load orders. Please try again.",
            "error"
        );

    } finally {
        dashboardLoading = false;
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

    const possibleArrays = [
        response.content,
        response.orders,
        response.data,
        response.result
    ];

    for (const item of possibleArrays) {
        if (Array.isArray(item)) {
            return item;
        }
    }

    return [];
}

/* ================= DASHBOARD STATISTICS ================= */

function updateDashboardStatistics(orders) {
    const totalOrders = orders.length;

    const pendingOrders = orders.filter(order => {
        const status = getOrderStatus(order);

        return ["PENDING", "PLACED"].includes(status);
    }).length;

    const totalEarnings = orders
        .filter(order => {
            const status = getOrderStatus(order);

            return !["REJECTED", "CANCELLED"].includes(status);
        })
        .reduce((total, order) => {
            return total + getOrderAmount(order);
        }, 0);

    setText("totalOrders", totalOrders);
    setText("pendingOrders", pendingOrders);
    setText("totalEarnings", formatCurrency(totalEarnings));

    // Food count will be connected after verifying the food-list API.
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
        .sort((a, b) => getOrderDate(b) - getOrderDate(a))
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
                    <span class="status-badge ${getStatusClass(status)}">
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

    if (["CONFIRMED", "ACCEPTED", "COMPLETED"].includes(normalized)) {
        return "status-accepted";
    }

    if (["REJECTED", "CANCELLED"].includes(normalized)) {
        return "status-rejected";
    }

    if (["PENDING", "PLACED"].includes(normalized)) {
        return "status-pending";
    }

    if (["PREPARING", "READY_FOR_PICKUP"].includes(normalized)) {
        return "status-preparing";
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
            error.message ||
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

/* ================= DASHBOARD MESSAGES ================= */

function showDashboardMessage(message, type = "error") {
    const tableBody = document.getElementById("recentOrders");

    if (!tableBody) return;

    let content = escapeHTML(message);

    if (type === "loading") {
        content = `
            <div class="loading-state">
                <div class="loading-spinner"></div>
                ${escapeHTML(message)}
            </div>
        `;
    }

    if (type === "error") {
        content = `
            <div class="error-state">
                ${escapeHTML(message)}
            </div>
        `;
    }

    tableBody.innerHTML = `
        <tr>
            <td colspan="4" class="empty-table">
                ${content}
            </td>
        </tr>
    `;
}
