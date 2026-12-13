
const API_BASE_URL = "http://localhost:8080/api/admin/coupons";

let coupons = [];
let editingId = null;

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token) {
    window.location.href = "../login.html";
}

if (role !== "ROLE_ADMIN") {
    alert("Access denied! Admin only.");
    window.location.href = "../login.html";
}

function getHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}

// Load coupons
async function loadCoupons() {
    const table = document.getElementById("couponTable");

    try {
        const response = await fetch(API_BASE_URL, {
            method: "GET",
            headers: getHeaders()
        });

        if (!response.ok) {
            throw new Error("Unable to load coupons");
        }

        coupons = await response.json();

        renderCoupons();
        updateStats();

    } catch (error) {
        console.error(error);
        table.innerHTML = `
            <tr>
                <td colspan="6" class="empty">
                    Unable to load coupons. Please check backend server.
                </td>
            </tr>`;
    }
}

// Render coupons
function renderCoupons() {
    const table = document.getElementById("couponTable");
    const search = document.getElementById("searchInput").value.toLowerCase();
    const filter = document.getElementById("statusFilter").value;

    const now = new Date();

    const filtered = coupons.filter(coupon => {
        const expired = new Date(coupon.validityPeriod) < now;

        const matchesSearch = (coupon.code || "").toLowerCase().includes(search);

        const matchesFilter =
            filter === "all" ||
            (filter === "active" && !expired) ||
            (filter === "expired" && expired);

        return matchesSearch && matchesFilter;
    });

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="empty">No coupons found.</td>
            </tr>`;
        return;
    }

    table.innerHTML = filtered.map(coupon => {
        const expired = new Date(coupon.validityPeriod) < now;

        return `
            <tr>
                <td class="coupon-code">${escapeHTML(coupon.code)}</td>
                <td>₹${Number(coupon.discountAmount).toFixed(2)}</td>
                <td>${formatDate(coupon.validityPeriod)}</td>
                <td>${escapeHTML(coupon.termsAndConditions || "-")}</td>
                <td>
                    <span class="status ${expired ? "expired" : "active"}">
                        ${expired ? "Expired" : "Active"}
                    </span>
                </td>
                <td>
                    <button class="action-btn"
                        onclick="editCoupon(${coupon.id})">Edit</button>
                    <button class="action-btn delete"
                        onclick="deleteCoupon(${coupon.id})">Delete</button>
                </td>
            </tr>`;
    }).join("");
}

// Stats
function updateStats() {
    const now = new Date();

    document.getElementById("totalCoupons").textContent = coupons.length;

    document.getElementById("activeCoupons").textContent =
        coupons.filter(c => new Date(c.validityPeriod) >= now).length;

    document.getElementById("expiredCoupons").textContent =
        coupons.filter(c => new Date(c.validityPeriod) < now).length;
}

// Open modal
function openModal() {
    editingId = null;
    document.getElementById("couponForm").reset();
    document.getElementById("modalTitle").textContent = "Create Coupon";
    document.getElementById("saveBtn").textContent = "Save Coupon";
    document.getElementById("couponModal").classList.add("show");
}

// Close modal
function closeModal() {
    document.getElementById("couponModal").classList.remove("show");
}

// Edit coupon
function editCoupon(id) {
    const coupon = coupons.find(c => c.id === id);

    if (!coupon) return;

    editingId = id;

    document.getElementById("code").value = coupon.code;
    document.getElementById("discountAmount").value = coupon.discountAmount;

    document.getElementById("validityPeriod").value =
        toDateTimeLocal(coupon.validityPeriod);

    document.getElementById("termsAndConditions").value =
        coupon.termsAndConditions || "";

    document.getElementById("modalTitle").textContent = "Edit Coupon";
    document.getElementById("saveBtn").textContent = "Update Coupon";

    document.getElementById("couponModal").classList.add("show");
}

// Create / Update
document.getElementById("couponForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const coupon = {
        code: document.getElementById("code").value.trim().toUpperCase(),
        discountAmount: Number(document.getElementById("discountAmount").value),
        validityPeriod: new Date(
            document.getElementById("validityPeriod").value
        ).toISOString(),
        termsAndConditions:
            document.getElementById("termsAndConditions").value.trim()
    };

    if (!coupon.code || coupon.discountAmount <= 0 ||
        !document.getElementById("validityPeriod").value) {
        alert("Please enter valid coupon details.");
        return;
    }

    const url = editingId
        ? `${API_BASE_URL}/${editingId}`
        : API_BASE_URL;

    const method = editingId ? "PUT" : "POST";

    const saveBtn = document.getElementById("saveBtn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    try {
        const response = await fetch(url, {
            method,
            headers: getHeaders(),
            body: JSON.stringify(coupon)
        });

        if (!response.ok) {
            const message = await response.text();
            throw new Error(message || "Unable to save coupon");
        }

        alert(editingId
            ? "Coupon updated successfully!"
            : "Coupon created successfully!");

        closeModal();
        await loadCoupons();

    } catch (error) {
        alert(error.message);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = editingId ? "Update Coupon" : "Save Coupon";
    }
});

// Delete coupon
async function deleteCoupon(id) {
    if (!confirm("Are you sure you want to delete this coupon?")) return;

    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: "DELETE",
            headers: getHeaders()
        });

        if (!response.ok) {
            throw new Error("Unable to delete coupon");
        }

        alert("Coupon deleted successfully!");
        await loadCoupons();

    } catch (error) {
        alert(error.message);
    }
}

// Date formatting
function formatDate(date) {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function toDateTimeLocal(date) {
    const d = new Date(date);
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

// HTML escape
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Search and filter
document.getElementById("searchInput").addEventListener("input", renderCoupons);
document.getElementById("statusFilter").addEventListener("change", renderCoupons);

// Logout
function logout() {
    sessionStorage.clear();
    window.location.href = "../login.html";
}

// Initial load
loadCoupons();
