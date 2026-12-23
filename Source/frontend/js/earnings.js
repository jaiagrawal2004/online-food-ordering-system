
"use strict";

// ==========================================
// FOODIEHUB - OWNER EARNINGS
// ==========================================

const API_BASE_URL = "http://localhost:5454";
const LOGIN_PAGE = "../login.html";

const token = sessionStorage.getItem("token");

let allOrders = [];
let revenueChart = null;

// ==========================================
// AUTHENTICATION
// ==========================================

if (!token) {
    window.location.href = LOGIN_PAGE;
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", function (event) {
    event.preventDefault();

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");

    window.location.href = LOGIN_PAGE;
});

// ==========================================
// DOM HELPERS
// ==========================================

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function formatRupees(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

// ==========================================
// ORDER DATA HELPERS
// ==========================================

function getPayment(order) {
    return order.payment || {};
}

function getAmount(order) {
    const payment = getPayment(order);

    return Number(
        payment.totalAmount ??
        order.totalAmount ??
        order.totalPrice ??
        0
    );
}

function getPaymentStatus(order) {
    const payment = getPayment(order);

    return String(
        payment.paymentStatus ||
        order.paymentStatus ||
        ""
    ).toUpperCase();
}

function getPaymentMethod(order) {
    const payment = getPayment(order);

    return String(
        payment.paymentMethod ||
        order.paymentMethod ||
        "UNKNOWN"
    ).toUpperCase();
}

function getOrderStatus(order) {
    return String(order.orderStatus || "").toUpperCase();
}

function getOrderDate(order) {
    if (!order.createdAt) {
        return null;
    }

    const date = new Date(order.createdAt);

    return Number.isNaN(date.getTime()) ? null : date;
}

function isPaid(order) {
    return getPaymentStatus(order) === "PAID";
}

function isPending(order) {
    return getPaymentStatus(order) === "PENDING";
}

function isCompleted(order) {
    const status = getOrderStatus(order);

    return ["COMPLETED", "DELIVERED"].includes(status);
}

// ==========================================
// DATE HELPERS
// ==========================================

function isSameDay(date1, date2) {
    if (!date1 || !date2) {
        return false;
    }

    return date1.getDate() === date2.getDate() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getFullYear() === date2.getFullYear();
}

function isSameMonth(date1, date2) {
    if (!date1 || !date2) {
        return false;
    }

    return date1.getMonth() === date2.getMonth() &&
        date1.getFullYear() === date2.getFullYear();
}

function isWithinDays(date, days) {
    if (!date) {
        return false;
    }

    const today = new Date();
    const startDate = new Date();

    startDate.setDate(today.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    return date >= startDate && date <= endDate;
}

// ==========================================
// REVENUE CHART
// ==========================================

function initializeChart() {
    const canvas = document.getElementById("revenueChart");

    if (!canvas || typeof Chart === "undefined") {
        console.error("Chart.js is not loaded.");
        return;
    }

    revenueChart = new Chart(canvas, {
        type: "line",

        data: {
            labels: [],

            datasets: [{
                label: "Revenue",
                data: [],
                borderColor: "#ff7548",
                backgroundColor: "rgba(255,117,72,0.10)",
                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 3,
                pointHoverRadius: 6,
                pointBackgroundColor: "#ff7548"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return "Revenue: " + formatRupees(context.parsed.y);
                        }
                    }
                }
            },

            scales: {
                y: {
                    beginAtZero: true,

                    ticks: {
                        callback: function (value) {
                            return "₹" + value;
                        }
                    },

                    grid: {
                        color: "#f1f1f5"
                    }
                },

                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Update chart according to selected filter
function updateChart() {
    if (!revenueChart) {
        return;
    }

    const selectedDays = Number(
        document.getElementById("periodFilter").value
    );

    const paidOrders = allOrders.filter(function (order) {
        return isPaid(order) &&
            isWithinDays(getOrderDate(order), selectedDays);
    });

    const labels = [];
    const values = [];

    if (selectedDays === 365) {
        const monthlyRevenue = {};

        // Last 12 months
        for (let i = 11; i >= 0; i--) {
            const date = new Date();

            date.setDate(1);
            date.setMonth(date.getMonth() - i);

            const key = date.getFullYear() + "-" + date.getMonth();

            labels.push(
                date.toLocaleString("en-IN", {
                    month: "short",
                    year: "2-digit"
                })
            );

            monthlyRevenue[key] = 0;
        }

        paidOrders.forEach(function (order) {
            const date = getOrderDate(order);

            if (!date) return;

            const key = date.getFullYear() + "-" + date.getMonth();

            if (monthlyRevenue[key] !== undefined) {
                monthlyRevenue[key] += getAmount(order);
            }
        });

        Object.values(monthlyRevenue).forEach(function (amount) {
            values.push(amount);
        });

    } else {
        const dailyRevenue = {};

        for (let i = selectedDays - 1; i >= 0; i--) {
            const date = new Date();

            date.setDate(date.getDate() - i);

            const key = date.toDateString();

            labels.push(
                date.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short"
                })
            );

            dailyRevenue[key] = 0;
        }

        paidOrders.forEach(function (order) {
            const date = getOrderDate(order);

            if (!date) return;

            const key = date.toDateString();

            if (dailyRevenue[key] !== undefined) {
                dailyRevenue[key] += getAmount(order);
            }
        });

        Object.values(dailyRevenue).forEach(function (amount) {
            values.push(amount);
        });
    }

    revenueChart.data.labels = labels;
    revenueChart.data.datasets[0].data = values;

    revenueChart.update();
}

// ==========================================
// SUMMARY CARDS
// ==========================================

function updateSummary() {
    const today = new Date();

    const paidOrders = allOrders.filter(isPaid);

    const totalEarnings = paidOrders.reduce(function (total, order) {
        return total + getAmount(order);
    }, 0);

    const todayEarnings = paidOrders
        .filter(function (order) {
            return isSameDay(getOrderDate(order), today);
        })
        .reduce(function (total, order) {
            return total + getAmount(order);
        }, 0);

    const monthlyEarnings = paidOrders
        .filter(function (order) {
            return isSameMonth(getOrderDate(order), today);
        })
        .reduce(function (total, order) {
            return total + getAmount(order);
        }, 0);

    const completedOrders = allOrders.filter(isCompleted).length;

    setText("totalEarnings", formatRupees(totalEarnings));
    setText("todayEarnings", formatRupees(todayEarnings));
    setText("monthlyEarnings", formatRupees(monthlyEarnings));
    setText("completedOrders", completedOrders);
}

// ==========================================
// PAYMENT BREAKDOWN
// ==========================================

function updateBreakdown() {
    let onlineEarnings = 0;
    let cashEarnings = 0;
    let pendingEarnings = 0;

    allOrders.forEach(function (order) {
        const amount = getAmount(order);
        const method = getPaymentMethod(order);

        if (isPaid(order)) {
            if (method === "RAZORPAY") {
                onlineEarnings += amount;
            }

            if (method === "COD") {
                cashEarnings += amount;
            }
        }

        if (isPending(order)) {
            pendingEarnings += amount;
        }
    });

    setText("onlineEarnings", formatRupees(onlineEarnings));
    setText("cashEarnings", formatRupees(cashEarnings));
    setText("pendingEarnings", formatRupees(pendingEarnings));
}

// ==========================================
// RECENT TRANSACTIONS
// ==========================================

function getStatusClass(status) {
    if (status === "PAID") {
        return "paid";
    }

    if (status === "PENDING") {
        return "pending";
    }

    if (status === "FAILED") {
        return "failed";
    }

    return "unknown";
}

function updateTransactions() {
    const table = document.getElementById("transactionTable");

    const sortedOrders = [...allOrders].sort(function (a, b) {
        const dateA = getOrderDate(a);
        const dateB = getOrderDate(b);

        return (dateB?.getTime() || 0) - (dateA?.getTime() || 0);
    });

    if (sortedOrders.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    No transactions found.
                </td>
            </tr>
        `;

        return;
    }

    table.innerHTML = sortedOrders.slice(0, 20).map(function (order) {
        const date = getOrderDate(order);

        const formattedDate = date
            ? date.toLocaleDateString("en-IN")
            : "N/A";

        const orderId = escapeHTML(order.id ?? "N/A");
        const method = escapeHTML(getPaymentMethod(order));
        const status = getPaymentStatus(order) || "UNKNOWN";
        const safeStatus = escapeHTML(status);
        const amount = formatRupees(getAmount(order));
        const statusClass = getStatusClass(status);

        return `
            <tr>
                <td><strong>#${orderId}</strong></td>
                <td>${formattedDate}</td>
                <td>${method}</td>
                <td><strong>${amount}</strong></td>
                <td>
                    <span class="status ${statusClass}">
                        ${safeStatus}
                    </span>
                </td>
            </tr>
        `;
    }).join("");
}

// ==========================================
// UPDATE ALL DASHBOARD DATA
// ==========================================

function updateDashboard() {
    updateSummary();
    updateBreakdown();
    updateChart();
    updateTransactions();
}

// ==========================================
// LOAD OWNER ORDERS API
// ==========================================

async function loadEarnings() {
    const refreshButton = document.getElementById("refreshBtn");
    const table = document.getElementById("transactionTable");

    if (!token) {
        window.location.href = LOGIN_PAGE;
        return;
    }

    refreshButton.disabled = true;
    refreshButton.textContent = "Loading...";

    table.innerHTML = `
        <tr>
            <td colspan="5" class="empty">
                Loading transactions...
            </td>
        </tr>
    `;

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/owner/orders`,
            {
                method: "GET",

                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        if (response.status === 401 || response.status === 403) {
            alert("Your session expired or you are not authorized to access this page.");

            sessionStorage.removeItem("token");
            sessionStorage.removeItem("role");

            window.location.href = LOGIN_PAGE;
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to fetch orders. HTTP status: " + response.status);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid response received from orders API.");
        }

        allOrders = data;

        updateDashboard();

        console.log("Owner orders loaded successfully:", allOrders);

    } catch (error) {
        console.error("Earnings API Error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    Unable to load transactions. Please check your backend server.
                </td>
            </tr>
        `;

        setText("totalEarnings", "—");
        setText("todayEarnings", "—");
        setText("monthlyEarnings", "—");
        setText("completedOrders", "—");
        setText("onlineEarnings", "—");
        setText("cashEarnings", "—");
        setText("pendingEarnings", "—");

    } finally {
        refreshButton.disabled = false;
        refreshButton.textContent = "↻ Refresh";
    }
}

// ==========================================
// FILTER EVENT
// ==========================================

document.getElementById("periodFilter").addEventListener("change", function () {
    updateChart();
});

// Refresh button
document.getElementById("refreshBtn").addEventListener("click", function () {
    loadEarnings();
});

// ==========================================
// INITIALIZE
// ==========================================

initializeChart();
loadEarnings();
