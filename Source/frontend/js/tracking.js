
"use strict";

/* =====================================================
   FOODIEHUB - CUSTOMER ORDER TRACKING
   Backend: Spring Boot
   Base URL: http://localhost:8080
   Authentication: JWT
===================================================== */

const API_BASE_URL = "http://localhost:8080";

let allOrders = [];
let selectedOrderId = null;
let selectedOrder = null;
let refreshTimer = null;
let isRefreshing = false;

/* =====================================================
   AUTHENTICATION
===================================================== */

function getToken() {

    const keys = [
        "jwt",
        "token",
        "jwtToken",
        "accessToken",
        "access_token",
        "authToken"
    ];

    for (const key of keys) {
        const value =
            localStorage.getItem(key) ||
            sessionStorage.getItem(key);

        if (value) {
            return value;
        }
    }

    return null;
}

function getAuthHeaders() {

    const token = getToken();

    if (!token) {
        throw new Error("Please login to track your order.");
    }

    return {
        "Content-Type": "application/json",
        "Authorization": token.startsWith("Bearer ")
            ? token
            : `Bearer ${token}`
    };
}

/* =====================================================
   DOM ELEMENTS
===================================================== */

const elements = {
    ordersList: document.getElementById("ordersList"),
    orderCount: document.getElementById("orderCount"),
    orderId: document.getElementById("orderId"),
    orderDate: document.getElementById("orderDate"),
    orderStatusBadge: document.getElementById("orderStatusBadge"),
    totalItems: document.getElementById("totalItems"),
    totalAmount: document.getElementById("totalAmount"),
    paymentStatus: document.getElementById("paymentStatus"),
    deliveryAddress: document.getElementById("deliveryAddress"),
    orderItems: document.getElementById("orderItems"),
    paymentDetails: document.getElementById("paymentDetails"),
    trackingDetails: document.getElementById("trackingDetails"),
    emptyState: document.getElementById("emptyState"),
    messageBox: document.getElementById("messageBox"),
    finalMessage: document.getElementById("finalMessage"),
    cancelOrderBtn: document.getElementById("cancelOrderBtn"),
    refreshBtn: document.getElementById("refreshBtn"),
    refreshDetailsBtn: document.getElementById("refreshDetailsBtn"),
    logoutBtn: document.getElementById("logoutBtn")
};

/* =====================================================
   API REQUEST
===================================================== */

async function apiRequest(endpoint, options = {}) {

    const response = await fetch(API_BASE_URL + endpoint, {
        ...options,
        headers: {
            ...getAuthHeaders(),
            ...(options.headers || {})
        }
    });

    const text = await response.text();

    let data = null;

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }
    }

    if (response.status === 401 || response.status === 403) {
        throw new Error("Session expired or access denied. Please login again.");
    }

    if (!response.ok) {
        const message =
            typeof data === "string"
                ? data
                : data?.message || data?.error || "Something went wrong.";

        throw new Error(message);
    }

    return data;
}

/* =====================================================
   HELPER FUNCTIONS
===================================================== */

function safe(value, fallback = "Not available") {

    if (value === null || value === undefined || value === "") {
        return fallback;
    }

    return value;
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

function formatCurrency(amount) {

    const number = Number(amount || 0);

    return number.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
}

function formatDate(date) {

    if (!date) return "Date not available";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return "Date not available";
    }

    return parsed.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getOrderStatus(order) {

    return String(order?.orderStatus || "PENDING")
        .trim()
        .toUpperCase();
}

function getOrderAmount(order) {

    return order?.totalAmount ??
           order?.totalPrice ??
           0;
}

function getOrderItems(order) {

    return Array.isArray(order?.items)
        ? order.items
        : [];
}

function getItemName(item) {

    return item?.food?.name ||
           item?.foodItem?.name ||
           item?.name ||
           item?.title ||
           "Food Item";
}

function getItemQuantity(item) {

    return Number(
        item?.quantity ??
        item?.qty ??
        1
    );
}

function getItemPrice(item) {

    return Number(
        item?.totalPrice ??
        item?.price ??
        item?.food?.price ??
        item?.foodItem?.price ??
        0
    );
}

/* =====================================================
   MESSAGE
===================================================== */

function showMessage(message, isError = false) {

    elements.messageBox.textContent = message;

    elements.messageBox.classList.remove("hidden", "error");

    if (isError) {
        elements.messageBox.classList.add("error");
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function hideMessage() {

    elements.messageBox.classList.add("hidden");
}

/* =====================================================
   LOAD CUSTOMER ORDERS
===================================================== */

async function loadOrders() {

    elements.ordersList.innerHTML =
        '<div class="loading">Loading your orders...</div>';

    try {

        const response = await apiRequest("/api/order/user");

        allOrders = Array.isArray(response) ? response : [];

        elements.orderCount.textContent =
            `${allOrders.length} Orders`;

        renderOrdersList();

        if (!allOrders.length) {

            selectedOrderId = null;
            selectedOrder = null;

            elements.trackingDetails.classList.add("hidden");
            elements.emptyState.classList.remove("hidden");

            elements.ordersList.innerHTML =
                '<div class="loading">No orders found.</div>';

            stopAutoRefresh();
            return;
        }

        const urlParams = new URLSearchParams(window.location.search);

        const requestedId = urlParams.get("orderId");

        const requestedOrder = requestedId
            ? allOrders.find(order => String(order.id) === String(requestedId))
            : null;

        const currentOrder = allOrders.find(
            order => String(order.id) === String(selectedOrderId)
        );

        const orderToSelect =
            requestedOrder ||
            currentOrder ||
            allOrders[0];

        await selectOrder(orderToSelect.id);

    } catch (error) {

        elements.ordersList.innerHTML = "";

        elements.trackingDetails.classList.add("hidden");
        elements.emptyState.classList.remove("hidden");

        showMessage(error.message, true);

        if (
            error.message.toLowerCase().includes("login") ||
            error.message.toLowerCase().includes("session")
        ) {
            // Login redirect is intentionally not assumed.
        }
    }
}

/* =====================================================
   RENDER ORDER LIST
===================================================== */

function renderOrdersList() {

    elements.ordersList.innerHTML = "";

    allOrders.forEach(order => {

        const status = getOrderStatus(order);

        const button = document.createElement("button");

        button.type = "button";

        button.className =
            "order-list-item" +
            (String(order.id) === String(selectedOrderId)
                ? " active"
                : "");

        button.innerHTML = `
            <div class="order-list-top">
                <strong>Order #${escapeHTML(order.id)}</strong>
                <span class="order-list-status">
                    ${escapeHTML(status.replaceAll("_", " "))}
                </span>
            </div>

            <p>${escapeHTML(formatDate(order.createdAt))}</p>

            <p><strong>${escapeHTML(formatCurrency(getOrderAmount(order)))}</strong></p>
        `;

        button.addEventListener("click", () => {
            selectOrder(order.id);
        });

        elements.ordersList.appendChild(button);
    });
}

/* =====================================================
   SELECT ORDER
===================================================== */

async function selectOrder(orderId) {

    selectedOrderId = orderId;

    hideMessage();

    renderOrdersList();

    elements.trackingDetails.classList.add("hidden");
    elements.emptyState.classList.add("hidden");

    try {

        const order = await apiRequest(
            `/api/order/${encodeURIComponent(orderId)}`
        );

        selectedOrder = order;

        renderTrackingDetails(order);

        elements.trackingDetails.classList.remove("hidden");

        renderOrdersList();

        startAutoRefresh();

        const url = new URL(window.location.href);

        url.searchParams.set("orderId", orderId);

        window.history.replaceState({}, "", url);

    } catch (error) {

        elements.emptyState.classList.remove("hidden");

        showMessage(error.message, true);
    }
}

/* =====================================================
   RENDER TRACKING DETAILS
===================================================== */

function renderTrackingDetails(order) {

    const status = getOrderStatus(order);

    elements.orderId.textContent = `#${order.id}`;

    elements.orderDate.textContent =
        formatDate(order.createdAt);

    elements.totalAmount.textContent =
        formatCurrency(getOrderAmount(order));

    const items = getOrderItems(order);

    const totalQuantity = items.reduce(
        (total, item) => total + getItemQuantity(item),
        0
    );

    elements.totalItems.textContent =
        order.totalItem || totalQuantity;

    elements.orderStatusBadge.textContent =
        status.replaceAll("_", " ");

    elements.orderStatusBadge.className =
        "status-badge";

    if (["COMPLETED", "DELIVERED"].includes(status)) {
        elements.orderStatusBadge.classList.add("success");
    }

    if (["CANCELLED", "REJECTED"].includes(status)) {
        elements.orderStatusBadge.classList.add("danger");
    }

    renderTimeline(status);

    renderAddress(order.deliveryAddress);

    renderFoodItems(items);

    renderPayment(order.payment);

    updateCancelButton(status);
}

/* =====================================================
   ORDER STATUS TIMELINE
===================================================== */

function renderTimeline(status) {

    const steps = [
        "placed",
        "confirmed",
        "preparing",
        "ready",
        "completed"
    ];

    const stepIndex = {
        PENDING: 0,
        PLACED: 0,
        CONFIRMED: 1,
        PREPARING: 2,
        READY_FOR_PICKUP: 3,
        COMPLETED: 4,
        DELIVERED: 4
    };

    const isCancelled =
        status === "CANCELLED" ||
        status === "REJECTED";

    const currentIndex = stepIndex[status];

    document.querySelectorAll(".timeline-step").forEach((step, index) => {

        step.classList.remove(
            "completed",
            "active",
            "pending"
        );

        if (isCancelled) {

            step.classList.add("pending");

            return;
        }

        if (currentIndex === undefined) {

            step.classList.add("pending");

            return;
        }

        if (index < currentIndex) {

            step.classList.add("completed");

        } else if (index === currentIndex) {

            step.classList.add("active");

        } else {

            step.classList.add("pending");
        }
    });

    elements.finalMessage.classList.add("hidden");

    if (isCancelled) {

        elements.finalMessage.textContent =
            status === "REJECTED"
                ? "Sorry! Your restaurant has rejected this order."
                : "This order has been cancelled.";

        elements.finalMessage.classList.remove("hidden");

    } else if (status === "COMPLETED" || status === "DELIVERED") {

        elements.finalMessage.textContent =
            "Your order has been completed successfully. Enjoy your meal!";

        elements.finalMessage.classList.remove("hidden");
    }
}

/* =====================================================
   DELIVERY ADDRESS
===================================================== */

function renderAddress(address) {

    if (!address || typeof address !== "object") {

        elements.deliveryAddress.textContent =
            "Delivery address information unavailable.";

        return;
    }

    const fields = [
        address.fullName,
        address.name,
        address.streetAddress,
        address.address,
        address.street,
        address.locality,
        address.city,
        address.state,
        address.zipCode,
        address.pinCode,
        address.mobile
    ];

    const uniqueValues = [...new Set(
        fields.filter(value =>
            value !== null &&
            value !== undefined &&
            String(value).trim() !== ""
        ).map(String)
    )];

    elements.deliveryAddress.textContent =
        uniqueValues.length
            ? uniqueValues.join(", ")
            : "Address information unavailable.";
}

/* =====================================================
   ORDER FOOD ITEMS
===================================================== */

function renderFoodItems(items) {

    if (!items.length) {

        elements.orderItems.textContent =
            "No food items found.";

        return;
    }

    elements.orderItems.innerHTML = items.map(item => {

        const name = getItemName(item);

        const quantity = getItemQuantity(item);

        const price = getItemPrice(item);

        return `
            <div class="food-item">
                <div>
                    <h3>${escapeHTML(name)}</h3>
                    <p>Quantity: ${escapeHTML(quantity)}</p>
                </div>

                <strong>${escapeHTML(formatCurrency(price))}</strong>
            </div>
        `;

    }).join("");
}

/* =====================================================
   PAYMENT DETAILS
===================================================== */

function renderPayment(payment) {

    if (!payment || typeof payment !== "object") {

        elements.paymentStatus.textContent = "N/A";

        elements.paymentDetails.textContent =
            "Payment information unavailable.";

        return;
    }

    const status =
        payment.status ||
        payment.paymentStatus ||
        "Information unavailable";

    elements.paymentStatus.textContent = status;

    const details = [
        ["Payment Status", status],
        ["Payment ID", payment.id],
        ["Payment Method", payment.paymentMethod || payment.method],
        ["Transaction ID", payment.transactionId || payment.razorpayPaymentId],
        ["Amount", payment.amount]
    ];

    elements.paymentDetails.innerHTML = details
        .filter(([label, value]) =>
            value !== undefined &&
            value !== null &&
            value !== ""
        )
        .map(([label, value]) => `
            <div class="payment-row">
                <span>${escapeHTML(label)}</span>
                <strong>${escapeHTML(value)}</strong>
            </div>
        `).join("");

    if (!elements.paymentDetails.innerHTML) {
        elements.paymentDetails.textContent =
            "Payment information unavailable.";
    }
}

/* =====================================================
   CANCEL ORDER
===================================================== */

function updateCancelButton(status) {

    const finalStatuses = [
        "CANCELLED",
        "REJECTED",
        "COMPLETED",
        "DELIVERED"
    ];

    elements.cancelOrderBtn.disabled =
        finalStatuses.includes(status);

    elements.cancelOrderBtn.textContent =
        finalStatuses.includes(status)
            ? "Cancellation Unavailable"
            : "Cancel Order";
}

async function cancelOrder() {

    if (!selectedOrderId || !selectedOrder) {
        return;
    }

    const status = getOrderStatus(selectedOrder);

    if (
        ["CANCELLED", "REJECTED", "COMPLETED", "DELIVERED"]
            .includes(status)
    ) {
        showMessage("This order cannot be cancelled.", true);
        return;
    }

    const confirmed = window.confirm(
        `Are you sure you want to cancel Order #${selectedOrderId}?`
    );

    if (!confirmed) return;

    elements.cancelOrderBtn.disabled = true;
    elements.cancelOrderBtn.textContent = "Cancelling...";

    try {

        const response = await apiRequest(
            `/api/order/${selectedOrderId}/cancel`,
            {
                method: "PUT"
            }
        );

        showMessage(
            typeof response === "string"
                ? response
                : "Order cancelled successfully."
        );

        await loadOrders();

    } catch (error) {

        showMessage(error.message, true);

        elements.cancelOrderBtn.disabled = false;
        elements.cancelOrderBtn.textContent = "Cancel Order";
    }
}

/* =====================================================
   MANUAL REFRESH
===================================================== */

async function refreshSelectedOrder() {

    if (!selectedOrderId || isRefreshing) return;

    isRefreshing = true;

    try {

        const updatedOrder = await apiRequest(
            `/api/order/${selectedOrderId}`
        );

        selectedOrder = updatedOrder;

        renderTrackingDetails(updatedOrder);

        renderOrdersList();

    } catch (error) {

        showMessage(error.message, true);

    } finally {

        isRefreshing = false;
    }
}

/* =====================================================
   AUTOMATIC STATUS REFRESH
===================================================== */

function startAutoRefresh() {

    stopAutoRefresh();

    refreshTimer = setInterval(() => {

        if (!document.hidden) {
            refreshSelectedOrder();
        }

    }, 15000);
}

function stopAutoRefresh() {

    if (refreshTimer) {

        clearInterval(refreshTimer);

        refreshTimer = null;
    }
}

/* =====================================================
   LOGOUT
===================================================== */

function logout() {

    const confirmed = window.confirm(
        "Are you sure you want to logout?"
    );

    if (!confirmed) return;

    const tokenKeys = [
        "jwt",
        "token",
        "jwtToken",
        "accessToken",
        "access_token",
        "authToken"
    ];

    tokenKeys.forEach(key => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
    });

    window.location.href = "../index.html";
}

/* =====================================================
   EVENT LISTENERS
===================================================== */

elements.cancelOrderBtn.addEventListener(
    "click",
    cancelOrder
);

elements.refreshBtn.addEventListener(
    "click",
    loadOrders
);

elements.refreshDetailsBtn.addEventListener(
    "click",
    refreshSelectedOrder
);

elements.logoutBtn.addEventListener(
    "click",
    logout
);

document.addEventListener("visibilitychange", () => {

    if (!document.hidden && selectedOrderId) {
        refreshSelectedOrder();
    }
});

/* =====================================================
   INITIALIZE
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    if (!getToken()) {

        showMessage(
            "Please login first to track your orders.",
            true
        );

        elements.ordersList.innerHTML =
            '<div class="loading">Login required.</div>';

        return;
    }

    loadOrders();
});

window.addEventListener("beforeunload", stopAutoRefresh);
