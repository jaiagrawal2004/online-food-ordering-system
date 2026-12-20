
document.addEventListener("DOMContentLoaded", () => {

    const ordersList = document.getElementById("ordersList");
    const ordersMessage = document.getElementById("ordersMessage");

    // ==========================================
    // LOAD CUSTOMER ORDERS
    // ==========================================

    async function loadOrders() {

        const token = ApiService.getToken();

        if (!token) {
            ordersMessage.style.display = "block";
            ordersMessage.textContent = "Please login to view your orders.";
            return;
        }

        try {

            ordersMessage.style.display = "block";
            ordersMessage.textContent = "Loading your orders...";

            const response = await ApiService.get("/api/order/user");

            const orders = Array.isArray(response)
                ? response
                : response?.content || response?.orders || response?.data || [];

            ordersList.innerHTML = "";

            if (!Array.isArray(orders) || orders.length === 0) {
                ordersMessage.style.display = "block";
                ordersMessage.textContent = "You have not placed any orders yet.";
                return;
            }

            ordersMessage.style.display = "none";

            orders.forEach(order => {
                ordersList.appendChild(createOrderCard(order));
            });

        } catch (error) {

            console.error("Orders loading error:", error);

            ordersMessage.style.display = "block";
            ordersMessage.textContent =
                error.message || "Unable to load orders. Please try again.";

        }
    }


    // ==========================================
    // CREATE ORDER CARD
    // ==========================================

    function createOrderCard(order) {

        const card = document.createElement("div");
        card.className = "order-card";

        const items = Array.isArray(order.items) ? order.items : [];

        const payment = order.payment || {};
        const address = order.deliveryAddress || {};

        const totalAmount = Number(
            order.totalAmount ??
            order.totalPrice ??
            payment.totalAmount ??
            0
        );

        const status = String(order.orderStatus || "PLACED")
            .toUpperCase()
            .trim();

        // ======================================
        // FOOD ITEMS
        // ======================================

        const itemHTML = items.length > 0

            ? items.map(item => {

                const food = item.food || {};

                const foodName = food.name || "Food Item";

                const quantity = Number(item.quantity || 0);

                const itemPrice = Number(item.totalPrice || 0);

                const image = getFoodImage(food);

                const ingredients = Array.isArray(item.ingredients)
                    ? item.ingredients
                    : [];

                return `
                    <div class="order-food-item">

                        <div class="food-image">

                            ${
                                image
                                    ? `<img
                                        src="${escapeHTML(image)}"
                                        alt="${escapeHTML(foodName)}"
                                        onerror="this.style.display='none'"
                                    >`
                                    : `<span>🍽️</span>`
                            }

                        </div>

                        <div class="food-details">

                            <h4>${escapeHTML(foodName)}</h4>

                            <p>Quantity: ${quantity}</p>

                            ${
                                ingredients.length
                                    ? `<small>
                                        Ingredients:
                                        ${ingredients.map(escapeHTML).join(", ")}
                                    </small>`
                                    : ""
                            }

                        </div>

                        <div class="food-price">
                            ₹${itemPrice.toFixed(2)}
                        </div>

                    </div>
                `;

            }).join("")

            : "<p>Order items unavailable</p>";


        // ======================================
        // DELIVERY ADDRESS
        // ======================================

        const addressHTML = address.id

            ? `
                <div class="order-address">

                    <h4>📍 Delivery Address</h4>

                    <p>
                        <strong>
                            ${escapeHTML(address.fullName || "")}
                        </strong>
                    </p>

                    <p>${escapeHTML(address.streetAddress || "")}</p>

                    <p>
                        ${escapeHTML(address.city || "")},
                        ${escapeHTML(address.state || "")}
                        ${escapeHTML(address.postalCode || "")}
                    </p>

                    <p>${escapeHTML(address.country || "")}</p>

                </div>
            `

            : `
                <div class="order-address">

                    <h4>📍 Delivery Address</h4>

                    <p>Address information unavailable</p>

                </div>
            `;


        // ======================================
        // PAYMENT DETAILS
        // ======================================

        const paymentMethod =
            payment.paymentMethod || "Not available";

        const paymentStatus =
            payment.paymentStatus || "Not available";


        // ======================================
        // ORDER TRACKING
        // ======================================

        const trackingHTML = createTrackingTimeline(status);


        // ======================================
        // FINAL ORDER CARD
        // ======================================

        card.innerHTML = `

            <div class="order-header">

                <div>

                    <h3>
                        Order #${escapeHTML(order.id ?? "")}
                    </h3>

                    <small>
                        ${formatDate(order.createdAt)}
                    </small>

                </div>

                <span class="order-status ${getStatusClass(status)}">

                    ${escapeHTML(status.replaceAll("_", " "))}

                </span>

            </div>


            <div class="order-items">

                ${itemHTML}

            </div>


            <div class="order-summary">

                <div>

                    <span>Total Items</span>

                    <strong>

                        ${Number(
                            order.totalItem ??
                            items.reduce((sum, item) =>
                                sum + Number(item.quantity || 0), 0
                            )
                        )}

                    </strong>

                </div>


                <div>

                    <span>Payment Method</span>

                    <strong>
                        ${escapeHTML(paymentMethod)}
                    </strong>

                </div>


                <div>

                    <span>Payment Status</span>

                    <strong>
                        ${escapeHTML(paymentStatus)}
                    </strong>

                </div>

            </div>


            ${trackingHTML}


            ${addressHTML}


            <div class="order-footer">

                <span class="order-total">

                    Total: ₹${totalAmount.toFixed(2)}

                </span>

            </div>

        `;

        return card;
    }


    // ==========================================
    // ORDER TRACKING TIMELINE
    // ==========================================

    function createTrackingTimeline(status) {

        // CANCELLED / REJECTED ORDER

        if (status === "CANCELLED" || status === "REJECTED") {

            return `

                <div class="order-tracking cancelled-tracking">

                    <h4>Order Tracking</h4>

                    <p>
                        ❌ This order has been
                        ${status.toLowerCase()}.
                    </p>

                </div>

            `;
        }


        // TRACKING STEPS

        const steps = [

            {
                title: "Order Placed",
                description: "Your order has been received"
            },

            {
                title: "Preparing",
                description: "Restaurant is preparing your food"
            },

            {
                title: "Out for Delivery",
                description: "Your order is on the way"
            },

            {
                title: "Delivered",
                description: "Your order has been delivered"
            }

        ];


        // BACKEND STATUS MAPPING

        const statusMap = {

            "PENDING": 0,
            "PLACED": 0,
            "CONFIRMED": 0,
            "ACCEPTED": 0,

            "PREPARING": 1,

            "READY_FOR_PICKUP": 2,
            "OUT_FOR_DELIVERY": 2,

            "COMPLETED": 3,
            "DELIVERED": 3

        };


        const currentStep = statusMap[status] ?? 0;


        // IMPORTANT FIX:
        // DELIVERED / COMPLETED = ALL FOUR STEPS COMPLETED

        const isDelivered =
            status === "DELIVERED" ||
            status === "COMPLETED";


        return `

            <div class="order-tracking">

                <h4>Order Tracking</h4>

                <div class="tracking-timeline">

                    ${steps.map((step, index) => {

                        let stepClass = "upcoming";

                        let icon = index + 1;


                        // ALL STEPS COMPLETED

                        if (isDelivered) {

                            stepClass = "completed";
                            icon = "✓";

                        }

                        // PREVIOUS STEPS COMPLETED

                        else if (index < currentStep) {

                            stepClass = "completed";
                            icon = "✓";

                        }

                        // CURRENT STEP

                        else if (index === currentStep) {

                            stepClass = "current";
                            icon = index + 1;

                        }


                        return `

                            <div class="tracking-step ${stepClass}">

                                <div class="tracking-circle">

                                    ${icon}

                                </div>

                                <div class="tracking-info">

                                    <strong>
                                        ${step.title}
                                    </strong>

                                    <small>
                                        ${step.description}
                                    </small>

                                </div>

                            </div>

                        `;

                    }).join("")}

                </div>

            </div>

        `;
    }


    // ==========================================
    // GET FOOD IMAGE
    // ==========================================

    function getFoodImage(food) {

        const images = food.images;

        if (Array.isArray(images)) {

            return images.find(image =>
                typeof image === "string" && image.trim()
            ) || "";

        }

        if (typeof images === "string") {

            return images.trim();

        }

        return "";
    }


    // ==========================================
    // ORDER STATUS COLOR
    // ==========================================

    function getStatusClass(status) {

        if (
            status === "COMPLETED" ||
            status === "DELIVERED"
        ) {

            return "status-delivered";

        }

        if (
            status === "CANCELLED" ||
            status === "REJECTED"
        ) {

            return "status-cancelled";

        }

        if (status === "PREPARING") {

            return "status-preparing";

        }

        if (
            status === "READY_FOR_PICKUP" ||
            status === "OUT_FOR_DELIVERY"
        ) {

            return "status-delivery";

        }

        if (
            status === "CONFIRMED" ||
            status === "ACCEPTED"
        ) {

            return "status-confirmed";

        }

        return "status-pending";
    }


    // ==========================================
    // FORMAT DATE
    // ==========================================

    function formatDate(value) {

        if (!value) {
            return "Date not available";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Date not available";
        }

        return date.toLocaleString("en-IN", {

            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"

        });
    }


    // ==========================================
    // PREVENT HTML INJECTION
    // ==========================================

    function escapeHTML(value) {

        return String(value).replace(/[&<>"']/g, char => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        })[char]);
    }


    // ==========================================
    // START
    // ==========================================

    if (typeof ApiService === "undefined") {

        ordersMessage.style.display = "block";
        ordersMessage.textContent =
            "API service not found. Please check api.js.";

        return;
    }

    loadOrders();

});
