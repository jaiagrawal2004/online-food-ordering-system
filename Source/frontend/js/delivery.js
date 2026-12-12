
/*
 * FoodieHub Delivery Panel
 *
 * IMPORTANT:
 * These delivery API routes are provisional.
 * Confirm the actual controller routes in your Spring Boot backend
 * before expecting live data or status updates.
 */

const DELIVERY_API = {
    baseUrl: "http://localhost:8080",
    orders: "/api/delivery/orders",
    updateStatus: (id, status) =>
        `/api/delivery/orders/${encodeURIComponent(id)}/status?status=${encodeURIComponent(status)}`
};

const page = document.body.dataset.page;

let allOrders = [];

function getToken() {
    return localStorage.getItem("jwt")
        || localStorage.getItem("token")
        || localStorage.getItem("Authorization")
        || "";
}

function getHeaders() {
    const token = getToken();

    return {
        "Content-Type": "application/json",
        ...(token
            ? { "Authorization": token.startsWith("Bearer ")
                ? token
                : `Bearer ${token}` }
            : {})
    };
}

async function apiRequest(path, options = {}) {
    const response = await fetch(
        DELIVERY_API.baseUrl + path,
        {
            ...options,
            headers: {
                ...getHeaders(),
                ...(options.headers || {})
            }
        }
    );

    const text = await response.text();
    let result = {};

    try {
        result = text ? JSON.parse(text) : {};
    } catch {
        result = { message: text };
    }

    if (!response.ok) {
        throw new Error(
            result.message || result.error ||
            `Request failed: HTTP ${response.status}`
        );
    }

    return result;
}

function extractOrders(result) {
    if (Array.isArray(result)) return result;
    if (Array.isArray(result.orders)) return result.orders;
    if (Array.isArray(result.data)) return result.data;
    if (Array.isArray(result.content)) return result.content;

    if (result.data && Array.isArray(result.data.orders)) {
        return result.data.orders;
    }

    return [];
}

function getOrderId(order) {
    return order.id ?? order.orderId ?? "—";
}

function getCustomerName(order) {
    return order.customer?.fullName
        || order.customer?.name
        || order.user?.fullName
        || order.customerName
        || "Customer";
}

function getAmount(order) {
    const amount = order.total ?? order.totalPrice ?? order.amount;

    return amount == null
        ? "—"
        : "₹" + Number(amount).toLocaleString("en-IN");
}

function getStatus(order) {
    return String(order.orderStatus || order.status || "ASSIGNED")
        .toUpperCase();
}

function getAddress(order) {
    const address = order.deliveryAddress || order.address
        || order.customer?.addresses?.[0];

    if (typeof address === "string") return address;

    if (address && typeof address === "object") {
        return [
            address.streetAddress,
            address.city,
            address.state,
            address.pinCode
        ].filter(Boolean).join(", ");
    }

    return "Address not available";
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

function statusBadge(status) {
    const cssClass = status === "DELIVERED"
        ? "delivered"
        : status === "CANCELLED"
            ? "cancelled"
            : "";

    return `<span class="badge ${cssClass}">
        ${escapeHTML(status.replaceAll("_", " "))}
    </span>`;
}

function setConnectionStatus(message, success = false) {
    const element = document.getElementById("connectionStatus");

    if (!element) return;

    element.textContent = message;
    element.style.background = success ? "#e7f7ef" : "#fff0e7";
    element.style.color = success ? "#16865b" : "#b85420";
}

function showMessage(id, message) {
    const element = document.getElementById(id);
    if (element) element.textContent = message;
}

async function loadOrders() {
    setConnectionStatus("Connecting...");

    try {
        const result = await apiRequest(DELIVERY_API.orders);

        allOrders = extractOrders(result);

        setConnectionStatus("API Connected", true);

        const updated = document.getElementById("lastUpdated");
        if (updated) {
            updated.textContent =
                "Updated: " + new Date().toLocaleTimeString();
        }

        if (page === "dashboard") {
            renderDashboard(result);
        }

        if (page === "orders") {
            renderOrders();
        }

    } catch (error) {
        setConnectionStatus("API unavailable");
        showMessage(
            page === "dashboard"
                ? "dashboardMessage"
                : "ordersMessage",
            error.message + " — Check delivery API route and authentication."
        );
    }
}

function renderDashboard(result) {
    const assigned = allOrders.length;

    const completed = allOrders.filter(
        order => getStatus(order) === "DELIVERED"
    ).length;

    const pending = allOrders.filter(
        order => !["DELIVERED", "CANCELLED"].includes(getStatus(order))
    ).length;

    const earnings = result.earnings ?? result.data?.earnings;

    document.getElementById("assignedCount").textContent = assigned;
    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("completedCount").textContent = completed;

    document.getElementById("earnings").textContent =
        earnings == null
            ? "—"
            : "₹" + Number(earnings).toLocaleString("en-IN");

    const tbody = document.getElementById("recentOrders");

    const recent = allOrders.slice(0, 5);

    if (!recent.length) {
        tbody.innerHTML = `
            <tr><td colspan="4" class="empty-cell">
                No assigned orders found.
            </td></tr>`;
        return;
    }

    tbody.innerHTML = recent.map(order => `
        <tr>
            <td>#${escapeHTML(getOrderId(order))}</td>
            <td>${escapeHTML(getCustomerName(order))}</td>
            <td>${escapeHTML(getAmount(order))}</td>
            <td>${statusBadge(getStatus(order))}</td>
        </tr>
    `).join("");
}

function renderOrders() {
    const tbody = document.getElementById("ordersTable");

    const search = (
        document.getElementById("searchInput")?.value || ""
    ).toLowerCase();

    const filter =
        document.getElementById("statusFilter")?.value || "ALL";

    const filtered = allOrders.filter(order => {
        const text = [
            getOrderId(order),
            getCustomerName(order)
        ].join(" ").toLowerCase();

        const matchesSearch = text.includes(search);
        const matchesStatus =
            filter === "ALL" || getStatus(order) === filter;

        return matchesSearch && matchesStatus;
    });

    document.getElementById("orderCount").textContent =
        `${filtered.length} orders`;

    if (!filtered.length) {
        tbody.innerHTML = `
            <tr><td colspan="6" class="empty-cell">
                No matching orders found.
            </td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(order => {
        const id = getOrderId(order);
        const status = getStatus(order);

        const nextStatus = {
            ASSIGNED: "PICKED_UP",
            PICKED_UP: "OUT_FOR_DELIVERY",
            OUT_FOR_DELIVERY: "DELIVERED"
        }[status];

        const action = nextStatus
            ? `<button class="primary-btn update-status"
                 data-id="${escapeHTML(id)}"
                 data-status="${nextStatus}">
                 ${nextStatus.replaceAll("_", " ")}
               </button>`
            : status === "DELIVERED"
                ? "Completed"
                : "No action";

        return `
            <tr>
                <td>#${escapeHTML(id)}</td>
                <td>${escapeHTML(getCustomerName(order))}</td>
                <td>${escapeHTML(getAddress(order))}</td>
                <td>${escapeHTML(getAmount(order))}</td>
                <td>${statusBadge(status)}</td>
                <td>${action}</td>
            </tr>
        `;
    }).join("");
}

async function updateOrderStatus(id, status) {
    if (!confirm(`Update order ${id} to ${status.replaceAll("_", " ")}?`)) {
        return;
    }

    try {
        await apiRequest(
            DELIVERY_API.updateStatus(id, status),
            { method: "PUT" }
        );

        showMessage("ordersMessage", "Order status updated successfully.");
        await loadOrders();

    } catch (error) {
        showMessage("ordersMessage", error.message);
    }
}

document.getElementById("refreshBtn")?.addEventListener(
    "click",
    loadOrders
);

document.getElementById("searchInput")?.addEventListener(
    "input",
    renderOrders
);

document.getElementById("statusFilter")?.addEventListener(
    "change",
    renderOrders
);

document.getElementById("ordersTable")?.addEventListener(
    "click",
    event => {
        const button = event.target.closest(".update-status");

        if (button) {
            updateOrderStatus(
                button.dataset.id,
                button.dataset.status
            );
        }
    }
);

document.getElementById("logoutBtn")?.addEventListener(
    "click",
    () => {
        if (confirm("Are you sure you want to logout?")) {
            localStorage.removeItem("jwt");
            localStorage.removeItem("token");
            localStorage.removeItem("Authorization");
            window.location.href = "../login.html";
        }
    }
);

loadOrders();
