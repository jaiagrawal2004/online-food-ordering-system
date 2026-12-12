
const token = sessionStorage.getItem("token");

if (!token) {
    window.location.href = "../login.html";
}

const checkoutItems = document.getElementById("checkoutItems");
const checkoutMessage = document.getElementById("checkoutMessage");
const placeOrderButton = document.getElementById("placeOrderButton");

let currentCart = null;
let isProcessing = false;

const money = value => "₹" + Number(value || 0).toFixed(2);

function showMessage(message, success = false) {
    checkoutMessage.textContent = message;
    checkoutMessage.style.color = success ? "#16834e" : "#c33b3b";
}

function getCartItems(cart) {
    return cart?.items || [];
}

function getItemName(item) {
    return item.food?.name || item.menuItem?.name || "Food Item";
}

function getItemPrice(item) {
    return Number(
        item.food?.price ??
        item.menuItem?.price ??
        item.price ??
        0
    );
}

function getItemQuantity(item) {
    return Number(item.quantity || 1);
}

function calculateSubtotal(items) {
    return items.reduce((sum, item) => {
        return sum + getItemPrice(item) * getItemQuantity(item);
    }, 0);
}

function getRestaurantId(cart) {
    const items = getCartItems(cart);

    const firstItem = items[0];

    return (
        firstItem?.food?.restaurant?.id ||
        firstItem?.menuItem?.restaurant?.id ||
        cart?.restaurant?.id ||
        cart?.restaurantId ||
        null
    );
}

function renderCart(cart) {
    currentCart = cart;

    const items = getCartItems(cart);
    checkoutItems.innerHTML = "";

    if (!items.length) {
        checkoutItems.innerHTML =
            '<p class="loading-text">Your cart is empty. Please add food items first.</p>';

        placeOrderButton.disabled = true;
        updateTotals(0);
        return;
    }

    placeOrderButton.disabled = false;

    items.forEach(item => {
        const row = document.createElement("div");
        row.className = "checkout-item";

        const name = document.createElement("span");
        name.className = "checkout-item-name";
        name.textContent =
            `${getItemName(item)} × ${getItemQuantity(item)}`;

        const price = document.createElement("strong");
        price.className = "checkout-item-price";

        const itemTotal = Number(
            item.totalPrice ??
            getItemPrice(item) * getItemQuantity(item)
        );

        price.textContent = money(itemTotal);

        row.append(name, price);
        checkoutItems.appendChild(row);
    });

    updateTotals(calculateSubtotal(items));
}

function updateTotals(subtotal) {
    // Backend currently calculates the actual order amount.
    const deliveryFee = 0;
    const taxes = 0;
    const discount = 0;

    const total = subtotal + deliveryFee + taxes - discount;

    document.getElementById("itemTotal").textContent = money(subtotal);
    document.getElementById("deliveryFee").textContent = money(deliveryFee);
    document.getElementById("taxAmount").textContent = money(taxes);
    document.getElementById("discountAmount").textContent =
        "- " + money(discount);
    document.getElementById("grandTotal").textContent = money(total);
}

async function loadCart() {
    try {
        const cart = await ApiService.get("/api/cart/");
        renderCart(cart);

    } catch (error) {
        checkoutItems.innerHTML =
            '<p class="loading-text">Unable to load cart. Please check your login and backend.</p>';

        placeOrderButton.disabled = true;
        showMessage(error.message || "Could not load your cart.");
    }
}

function getAddressData() {
    return {
        fullName: document.getElementById("fullName").value.trim(),
        streetAddress: document.getElementById("address").value.trim(),
        city: document.getElementById("city").value.trim(),
        state: document.getElementById("state").value.trim(),
        postalCode: document.getElementById("pincode").value.trim(),
        country: document.getElementById("country").value.trim()
    };
}

function loadRazorpayScript() {
    return new Promise((resolve, reject) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";

        script.onload = () => resolve(true);
        script.onerror = () => reject(
            new Error("Unable to load Razorpay checkout.")
        );

        document.head.appendChild(script);
    });
}

async function startRazorpayPayment(paymentResponse) {
    await loadRazorpayScript();

    if (!paymentResponse.razorpayKeyId ||
        !paymentResponse.razorpayOrderId) {
        throw new Error("Razorpay payment details are missing.");
    }

    return new Promise((resolve, reject) => {

        const options = {
            key: paymentResponse.razorpayKeyId,

            amount: paymentResponse.amount,
            currency: paymentResponse.currency || "INR",

            name: "FoodieHub",
            description: "Food Order Payment",

            order_id: paymentResponse.razorpayOrderId,

            handler: async function (response) {
                try {
                    showMessage("Verifying your payment...");

                    const verificationRequest = {
                        orderId: paymentResponse.orderId,
                        razorpayOrderId: response.razorpay_order_id,
                        razorpayPaymentId: response.razorpay_payment_id,
                        razorpaySignature: response.razorpay_signature
                    };

                    const verificationResult = await ApiService.post(
                        "/api/payment/verify",
                        verificationRequest
                    );

                    showMessage(
                        "Payment successful! Your order has been placed. Order ID: " +
                        verificationResult.orderId,
                        true
                    );

                    placeOrderButton.textContent = "Order Placed";
                    placeOrderButton.disabled = true;

                    resolve(verificationResult);

                } catch (error) {
                    showMessage(
                        error.message ||
                        "Payment verification failed. Please contact support."
                    );
                    reject(error);
                }
            },

            prefill: {
                name: document.getElementById("fullName").value.trim()
            },

            theme: {
                color: "#fc8019"
            },

            modal: {
                ondismiss: function () {
                    showMessage(
                        "Payment window closed. Your payment may still be pending."
                    );
                    reject(new Error("Payment window closed."));
                }
            }
        };

        const razorpay = new Razorpay(options);

        razorpay.on("payment.failed", function (response) {
            showMessage(
                response.error?.description || "Payment failed."
            );
            reject(new Error("Razorpay payment failed."));
        });

        razorpay.open();
    });
}

async function placeOrder() {
    if (isProcessing) {
        return;
    }

    const addressForm = document.getElementById("addressForm");

    if (!addressForm.reportValidity()) {
        return;
    }

    if (!currentCart || !getCartItems(currentCart).length) {
        showMessage("Your cart is empty.");
        return;
    }

    const restaurantId = getRestaurantId(currentCart);

    if (!restaurantId) {
        showMessage(
            "Restaurant ID not found in cart. Please share your cart API response."
        );
        return;
    }

    const selectedPayment = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedPayment) {
        showMessage("Please select a payment method.");
        return;
    }

    const paymentMethod = selectedPayment.value;

    const orderRequest = {
        restaurantId: Number(restaurantId),
        deliveryAddress: getAddressData(),
        paymentMethod: paymentMethod
    };

    try {
        isProcessing = true;
        placeOrderButton.disabled = true;
        placeOrderButton.textContent = "Processing...";

        showMessage("Creating your order...");

        const paymentResponse = await ApiService.post(
            "/api/order",
            orderRequest
        );

        if (!paymentResponse || !paymentResponse.orderId) {
            throw new Error("Invalid order response from backend.");
        }

        if (paymentMethod === "COD") {

            showMessage(
                "Order placed successfully! Order ID: " +
                paymentResponse.orderId +
                ". Pay when your food arrives.",
                true
            );

            placeOrderButton.textContent = "Order Placed";

            // COD backend already removes checkout items.
            currentCart = { items: [] };

            return;
        }

        if (paymentMethod === "RAZORPAY") {
            await startRazorpayPayment(paymentResponse);
        }

    } catch (error) {
        showMessage(
            error.message || "Unable to place your order."
        );

        placeOrderButton.disabled = false;
        placeOrderButton.textContent = "Place Order →";

    } finally {
        isProcessing = false;
    }
}

document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
    input.addEventListener("change", function () {
        const note = document.getElementById("paymentNote");

        note.textContent = this.value === "COD"
            ? "Pay cash when your order arrives."
            : "Secure online payment through Razorpay.";
    });
});

placeOrderButton.addEventListener("click", placeOrder);

loadCart();
