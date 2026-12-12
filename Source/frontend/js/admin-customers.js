
"use strict";

/* =========================================================
   FOODIEHUB - ADMIN CUSTOMERS
   Backend: Spring Boot
   API: GET /api/admin/users/customers
========================================================= */

let allCustomers = [];
let filteredCustomers = [];

let currentPage = 1;
let customersPerPage = 10;
let currentSort = "newest";
let currentStatusFilter = "ALL";

let isLoadingCustomers = false;

/* =========================================================
   INITIALIZATION
========================================================= */

document.addEventListener("DOMContentLoaded", function () {
    initializeCustomersPage();
});

function initializeCustomersPage() {

    loadCustomers();

    // Search
    const searchInput = document.getElementById("searchCustomer");

    if (searchInput) {
        searchInput.addEventListener("input", function () {
            currentPage = 1;
            applyCustomerFilters();
        });
    }

    // Refresh
    const refreshButton = document.getElementById("refreshBtn");

    if (refreshButton) {
        refreshButton.addEventListener("click", loadCustomers);
    }

    // Status filter
    const statusFilter = document.getElementById("statusFilter");

    if (statusFilter) {
        statusFilter.addEventListener("change", function () {
            currentStatusFilter = this.value || "ALL";
            currentPage = 1;
            applyCustomerFilters();
        });
    }

    // Sorting
    const sortSelect = document.getElementById("sortCustomers");

    if (sortSelect) {
        sortSelect.addEventListener("change", function () {
            currentSort = this.value || "newest";
            currentPage = 1;
            applyCustomerFilters();
        });
    }

    // Page size
    const pageSizeSelect = document.getElementById("customersPerPage");

    if (pageSizeSelect) {
        pageSizeSelect.addEventListener("change", function () {
            customersPerPage = Number(this.value) || 10;
            currentPage = 1;
            displayCustomers();
        });
    }

    // CSV export
    const exportButton = document.getElementById("exportCustomers");

    if (exportButton) {
        exportButton.addEventListener("click", exportCustomersCSV);
    }

    // Close modal
    const closeButton = document.getElementById("closeModalBtn");

    if (closeButton) {
        closeButton.addEventListener("click", closeCustomerModal);
    }

    // Click outside modal
    const modal = document.getElementById("customerModal");

    if (modal) {
        modal.addEventListener("click", function (event) {
            if (event.target === modal) {
                closeCustomerModal();
            }
        });
    }

    // Escape key
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeCustomerModal();
        }
    });

    // Logout
    const logoutButton = document.getElementById("logoutBtn");

    if (logoutButton) {
        logoutButton.addEventListener("click", function (event) {
            event.preventDefault();
            logoutAdmin();
        });
    }

    // Pagination
    const previousButton = document.getElementById("previousPage");

    if (previousButton) {
        previousButton.addEventListener("click", previousPage);
    }

    const nextButton = document.getElementById("nextPage");

    if (nextButton) {
        nextButton.addEventListener("click", nextPage);
    }
}

/* =========================================================
   LOAD CUSTOMERS FROM BACKEND
========================================================= */

async function loadCustomers() {

    const tableBody = document.getElementById("customersTableBody");
    const refreshButton = document.getElementById("refreshBtn");

    if (isLoadingCustomers) {
        return;
    }

    isLoadingCustomers = true;

    if (refreshButton) {
        refreshButton.disabled = true;
    }

    if (tableBody) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    Loading customers...
                </td>
            </tr>
        `;
    }

    try {

        if (typeof ApiService === "undefined") {
            throw new Error("ApiService not found. Check api.js.");
        }

        const response = await ApiService.get(
            "/api/admin/users/customers"
        );

        allCustomers = extractCustomerArray(response);

        currentPage = 1;

        updateCustomerStatistics();

        applyCustomerFilters();

        showMessage(
            `Loaded ${allCustomers.length} customers.`,
            "success"
        );

    } catch (error) {

        console.error("Customer loading error:", error);

        allCustomers = [];
        filteredCustomers = [];

        updateCustomerStatistics();

        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-message">
                        ${escapeHTML(getErrorMessage(error))}
                    </td>
                </tr>
            `;
        }

        updatePagination();
        updateFilteredCount();

        showMessage(
            "Unable to load customers. Check Admin login and backend.",
            "error"
        );

    } finally {

        isLoadingCustomers = false;

        if (refreshButton) {
            refreshButton.disabled = false;
        }
    }
}

/* =========================================================
   NORMALIZE API RESPONSE
========================================================= */

function extractCustomerArray(response) {

    if (Array.isArray(response)) {
        return response;
    }

    if (response && Array.isArray(response.data)) {
        return response.data;
    }

    if (response && Array.isArray(response.content)) {
        return response.content;
    }

    if (response && Array.isArray(response.customers)) {
        return response.customers;
    }

    if (
        response &&
        response.data &&
        Array.isArray(response.data.content)
    ) {
        return response.data.content;
    }

    return [];
}

/* =========================================================
   FILTER CUSTOMERS
========================================================= */

function applyCustomerFilters() {

    const searchInput = document.getElementById("searchCustomer");

    const searchText = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    filteredCustomers = allCustomers.filter(function (customer) {

        const name = String(customer.fullName || "").toLowerCase();
        const email = String(customer.email || "").toLowerCase();
        const id = String(customer.id || "");

        const status = String(
            customer.status || "NOT SET"
        ).toUpperCase();

        const matchesSearch =
            name.includes(searchText) ||
            email.includes(searchText) ||
            id.includes(searchText);

        const matchesStatus =
            currentStatusFilter === "ALL" ||
            status === currentStatusFilter;

        return matchesSearch && matchesStatus;
    });

    sortCustomers();

    currentPage = 1;

    displayCustomers();
    updateFilteredCount();
}

/* =========================================================
   SORT CUSTOMERS
========================================================= */

function sortCustomers() {

    filteredCustomers.sort(function (a, b) {

        switch (currentSort) {

            case "oldest":
                return Number(a.id || 0) - Number(b.id || 0);

            case "name-asc":
                return String(a.fullName || "").localeCompare(
                    String(b.fullName || "")
                );

            case "name-desc":
                return String(b.fullName || "").localeCompare(
                    String(a.fullName || "")
                );

            case "newest":
            default:
                return Number(b.id || 0) - Number(a.id || 0);
        }
    });
}

/* =========================================================
   DISPLAY CUSTOMERS
========================================================= */

function displayCustomers() {

    const tableBody = document.getElementById("customersTableBody");

    if (!tableBody) {
        return;
    }

    if (filteredCustomers.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    No customers found.
                </td>
            </tr>
        `;

        updatePagination();
        updateFilteredCount();

        return;
    }

    const totalPages = Math.ceil(
        filteredCustomers.length / customersPerPage
    );

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * customersPerPage;

    const pageCustomers = filteredCustomers.slice(
        startIndex,
        startIndex + customersPerPage
    );

    tableBody.innerHTML = pageCustomers.map(function (customer) {

        const status = String(
            customer.status || "NOT SET"
        ).toUpperCase();

        return `
            <tr>
                <td>#${escapeHTML(customer.id)}</td>

                <td>
                    <div class="customer-name">
                        ${escapeHTML(customer.fullName || "Unknown")}
                    </div>
                </td>

                <td>${escapeHTML(customer.email || "—")}</td>

                <td>${escapeHTML(getCustomerPhone(customer))}</td>

                <td>
                    <span class="status-badge ${getStatusClass(status)}">
                        ${escapeHTML(status)}
                    </span>
                </td>

                <td>
                    <button
                        type="button"
                        class="view-btn"
                        data-customer-id="${escapeHTML(customer.id)}">
                        View Details
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    // View Details button event listener
    tableBody.querySelectorAll(".view-btn").forEach(function (button) {

        button.addEventListener("click", function () {

            const customerId = this.dataset.customerId;

            viewCustomer(customerId);
        });
    });

    updatePagination();
    updateFilteredCount();
}

/* =========================================================
   CUSTOMER STATISTICS
========================================================= */

function updateCustomerStatistics() {

    const total = allCustomers.length;

    const active = allCustomers.filter(function (customer) {

        return String(customer.status || "").toUpperCase() === "ACTIVE";

    }).length;

    const inactive = allCustomers.filter(function (customer) {

        return String(customer.status || "").toUpperCase() === "INACTIVE";

    }).length;

    const totalElement = document.getElementById("totalCustomers");
    const activeElement = document.getElementById("activeCustomers");
    const inactiveElement = document.getElementById("inactiveCustomers");
    const otherElement = document.getElementById("otherUsers");

    if (totalElement) {
        totalElement.textContent = total;
    }

    if (activeElement) {
        activeElement.textContent = active;
    }

    // Support current HTML ID
    if (inactiveElement) {
        inactiveElement.textContent = inactive;
    }

    // Your HTML currently uses otherUsers
    if (otherElement) {
        otherElement.textContent = inactive;
    }
}

/* =========================================================
   FILTERED CUSTOMER COUNT
========================================================= */

function updateFilteredCount() {

    const element = document.getElementById("filteredCustomers");

    if (element) {
        element.textContent = filteredCustomers.length;
    }
}

/* =========================================================
   STATUS BADGES
========================================================= */

function getStatusClass(status) {

    switch (status) {

        case "ACTIVE":
            return "status-active";

        case "INACTIVE":
            return "status-inactive";

        case "BLOCKED":
            return "status-blocked";

        case "SUSPENDED":
            return "status-suspended";

        default:
            return "status-unknown";
    }
}

/* =========================================================
   CUSTOMER PHONE
========================================================= */

function getCustomerPhone(customer) {

    return customer.phone ||
        customer.mobile ||
        customer.phoneNumber ||
        "—";
}

/* =========================================================
   VIEW CUSTOMER DETAILS
========================================================= */

function viewCustomer(customerId) {

    const customer = allCustomers.find(function (item) {

        return String(item.id) === String(customerId);

    });

    if (!customer) {

        showMessage("Customer not found.", "error");

        return;
    }

    const modal = document.getElementById("customerModal");
    const details = document.getElementById("customerDetails");

    if (!modal || !details) {

        alert(
            "Customer ID: " + customer.id +
            "\nName: " + (customer.fullName || "—") +
            "\nEmail: " + (customer.email || "—") +
            "\nStatus: " + (customer.status || "Not set")
        );

        return;
    }

    const status = String(
        customer.status || "NOT SET"
    ).toUpperCase();

    details.innerHTML = `

        <div class="customer-detail-content">

            <div class="customer-detail-header">

                <div class="customer-avatar">
                    ${escapeHTML(getInitials(customer.fullName))}
                </div>

                <div>
                    <h3>
                        ${escapeHTML(customer.fullName || "Unknown")}
                    </h3>

                    <p>
                        ${escapeHTML(customer.email || "—")}
                    </p>
                </div>

            </div>

            <div class="customer-detail-row">
                <strong>Customer ID</strong>
                <span>#${escapeHTML(customer.id)}</span>
            </div>

            <div class="customer-detail-row">
                <strong>Full Name</strong>
                <span>${escapeHTML(customer.fullName || "—")}</span>
            </div>

            <div class="customer-detail-row">
                <strong>Email</strong>
                <span>${escapeHTML(customer.email || "—")}</span>
            </div>

            <div class="customer-detail-row">
                <strong>Phone</strong>
                <span>${escapeHTML(getCustomerPhone(customer))}</span>
            </div>

            <div class="customer-detail-row">
                <strong>Role</strong>
                <span>${escapeHTML(customer.role || "ROLE_CUSTOMER")}</span>
            </div>

            <div class="customer-detail-row">
                <strong>Status</strong>

                <span class="status-badge ${getStatusClass(status)}">
                    ${escapeHTML(status)}
                </span>
            </div>

        </div>
    `;

    modal.classList.remove("hidden");
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
}

/* =========================================================
   CLOSE CUSTOMER MODAL
========================================================= */

function closeCustomerModal() {

    const modal = document.getElementById("customerModal");

    if (modal) {

        modal.classList.add("hidden");
        modal.style.display = "none";
        modal.setAttribute("aria-hidden", "true");
    }
}

/* =========================================================
   CUSTOMER AVATAR INITIALS
========================================================= */

function getInitials(name) {

    if (!name) {
        return "C";
    }

    return String(name)
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(function (part) {
            return part.charAt(0).toUpperCase();
        })
        .join("");
}

/* =========================================================
   PAGINATION
========================================================= */

function updatePagination() {

    const totalPages = Math.max(
        1,
        Math.ceil(filteredCustomers.length / customersPerPage)
    );

    const pageInfo = document.getElementById("pageInfo");

    if (pageInfo) {
        pageInfo.textContent =
            `Page ${currentPage} of ${totalPages}`;
    }

    const previousButton = document.getElementById("previousPage");
    const nextButton = document.getElementById("nextPage");

    if (previousButton) {
        previousButton.disabled = currentPage <= 1;
    }

    if (nextButton) {
        nextButton.disabled = currentPage >= totalPages;
    }

    const paginationContainer = document.getElementById("pagination");

    if (paginationContainer) {
        paginationContainer.style.display =
            filteredCustomers.length > 0 ? "flex" : "none";
    }
}

function previousPage() {

    if (currentPage > 1) {

        currentPage--;

        displayCustomers();
    }
}

function nextPage() {

    const totalPages = Math.ceil(
        filteredCustomers.length / customersPerPage
    );

    if (currentPage < totalPages) {

        currentPage++;

        displayCustomers();
    }
}

function goToPage(page) {

    const totalPages = Math.ceil(
        filteredCustomers.length / customersPerPage
    );

    if (page >= 1 && page <= totalPages) {

        currentPage = page;

        displayCustomers();
    }
}

/* =========================================================
   EXPORT CUSTOMERS CSV
========================================================= */

function exportCustomersCSV() {

    if (filteredCustomers.length === 0) {

        showMessage(
            "No customers available to export.",
            "error"
        );

        return;
    }

    const headers = [
        "Customer ID",
        "Full Name",
        "Email",
        "Phone",
        "Role",
        "Status"
    ];

    const rows = filteredCustomers.map(function (customer) {

        return [
            customer.id,
            customer.fullName || "",
            customer.email || "",
            getCustomerPhone(customer),
            customer.role || "",
            customer.status || ""
        ];
    });

    const csvContent = [headers, ...rows]
        .map(function (row) {

            return row.map(function (value) {

                return '"' +
                    String(value).replace(/"/g, '""') +
                    '"';

            }).join(",");
        })
        .join("\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        {
            type: "text/csv;charset=utf-8;"
        }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "foodiehub-customers.csv";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    showMessage(
        "Customer CSV downloaded successfully.",
        "success"
    );
}

/* =========================================================
   ESCAPE HTML
========================================================= */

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

/* =========================================================
   ERROR MESSAGE
========================================================= */

function getErrorMessage(error) {

    if (error && error.response && error.response.data) {

        const data = error.response.data;

        if (typeof data === "string") {
            return data;
        }

        return data.message ||
            data.error ||
            "Server error.";
    }

    return error && error.message
        ? error.message
        : "Something went wrong.";
}

/* =========================================================
   NOTIFICATION
========================================================= */

function showMessage(message, type) {

    let notification = document.getElementById(
        "customerNotification"
    );

    if (!notification) {

        notification = document.createElement("div");

        notification.id = "customerNotification";

        notification.style.position = "fixed";
        notification.style.top = "20px";
        notification.style.right = "20px";
        notification.style.zIndex = "99999";
        notification.style.padding = "12px 20px";
        notification.style.borderRadius = "8px";
        notification.style.color = "#fff";
        notification.style.fontSize = "14px";
        notification.style.boxShadow =
            "0 4px 12px rgba(0,0,0,0.2)";

        document.body.appendChild(notification);
    }

    notification.textContent = message;

    notification.style.background =
        type === "success" ? "#16803c" :
        type === "error" ? "#c62828" :
        "#222";

    notification.style.display = "block";

    window.clearTimeout(notification.hideTimer);

    notification.hideTimer = window.setTimeout(function () {

        notification.style.display = "none";

    }, 3000);
}

/* =========================================================
   ADMIN LOGOUT
========================================================= */

function logoutAdmin() {

    const confirmed = confirm(
        "Are you sure you want to logout?"
    );

    if (!confirmed) {
        return;
    }

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");

    localStorage.removeItem("token");
    localStorage.removeItem("role");

    window.location.href = "../login.html";
}

/* =========================================================
   GLOBAL FUNCTIONS
========================================================= */

window.loadCustomers = loadCustomers;
window.applyCustomerFilters = applyCustomerFilters;
window.sortCustomers = sortCustomers;
window.displayCustomers = displayCustomers;
window.viewCustomer = viewCustomer;
window.closeCustomerModal = closeCustomerModal;
window.previousPage = previousPage;
window.nextPage = nextPage;
window.goToPage = goToPage;
window.exportCustomersCSV = exportCustomersCSV;
window.logoutAdmin = logoutAdmin;
