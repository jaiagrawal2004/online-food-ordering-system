
/* =====================================================
   FOODIEHUB - ADMIN DASHBOARD JS
   Backend: Spring Boot
   API Base URL: http://localhost:8080
===================================================== */

document.addEventListener("DOMContentLoaded", () => {
    checkAdminLogin();
    setupSidebar();
    setupLogout();
    loadAdminDashboard();
});

// ==========================================
// CHECK ADMIN LOGIN
// ==========================================

function checkAdminLogin() {
    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    if (!token) {
        window.location.href = "../login.html";
        return;
    }

    if (role !== "ROLE_ADMIN") {
        alert("Access denied! Admin only.");
        window.location.href = "../login.html";
    }
}

// ==========================================
// LOAD ADMIN DASHBOARD
// ==========================================

async function loadAdminDashboard() {
    try {
        const token = sessionStorage.getItem("token");

        const response = await fetch(
            "http://localhost:8080/api/admin/orders",
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        if (!response.ok) {
            throw new Error("Unable to load dashboard data");
        }

        const orders = await response.json();

        updateDashboardStats(orders);

    } catch (error) {
        console.error("Admin Dashboard Error:", error);
        showMessage("Dashboard data could not be loaded.");
    }
}

// ==========================================
// UPDATE DASHBOARD STATS
// ==========================================

function updateDashboardStats(orders) {
    if (!Array.isArray(orders)) return;

    const totalOrders = orders.length;

    const totalRevenue = orders.reduce((total, order) => {
        return total + Number(order.totalAmount || 0);
    }, 0);

    const pendingOrders = orders.filter(order =>
        String(order.orderStatus).toUpperCase() === "PENDING"
    ).length;

    setText("totalOrders", totalOrders);
    setText("totalRevenue", "₹" + totalRevenue.toLocaleString("en-IN"));
    setText("pendingOrders", pendingOrders);
}

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

function setupSidebar() {
    const menuItems = document.querySelectorAll(".sidebar a");

    menuItems.forEach(item => {
        item.addEventListener("click", function () {
            menuItems.forEach(link =>
                link.classList.remove("active")
            );

            this.classList.add("active");
        });
    });
}

// ==========================================
// LOGOUT
// ==========================================

function setupLogout() {
    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", logoutAdmin);
    }
}

function logoutAdmin() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");

    window.location.href = "../login.html";
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function showMessage(message) {
    const element = document.getElementById("adminMessage");

    if (element) {
        element.textContent = message;
    }
}
