
const token = sessionStorage.getItem("token");

if (!token) {
    window.location.href = "../login.html";
}

const checkoutItems = document.getElementById("checkoutItems");
const checkoutMessage = document.getElementById("checkoutMessage");
const placeOrderButton = document.getElementById("placeOrderButton");

let currentCart = null;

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
    return Number(item.food?.price || item.menuItem?.price || item.price || 0);
}

function getItemQuantity(item) {
    return Number(item.quantity || 1);
}

function calculateSubtotal(items) {
    return items.reduce((sum, item) => {
        return sum + getItemPrice(item) * getItemQuantity(item);
    }, 0);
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
        name.textContent = `${getItemName(item)} × ${getItemQuantity(item)}`;

        const price = document.createElement("strong");
        price.className = "checkout-item-price";
        price.textContent = money(getItemPrice(item) * getItemQuantity(item));

        row.append(name, price);
        checkoutItems.appendChild(row);
    });

    updateTotals(calculateSubtotal(items));
}

function updateTotals(subtotal) {
    // Delivery fee, taxes and discount are placeholders.
    const deliveryFee = 0;
    const taxes = 0;
    const discount = 0;

    const total = subtotal + deliveryFee + taxes - discount;

    document.getElementById("itemTotal").textContent = money(subtotal);
    document.getElementById("deliveryFee").textContent = money(deliveryFee);
    document.getElementById("taxAmount").textContent = money(taxes);
    document.getElementById("discountAmount").textContent = "- " + money(discount);
    document.getElementById("grandTotal").textContent = money(total);
}

async function loadCart() {
    try {
        if (typeof ApiService === "undefined") {
            throw new Error("API service is not loaded.");
        }

        const cart = await ApiService.get(API.cart);
        renderCart(cart);

    } catch (error) {
        checkoutItems.innerHTML =
            '<p class="loading-text">Unable to load cart. Please check your login and backend.</p>';

        placeOrderButton.disabled = true;
        showMessage(error.message || "Could not load your cart.");
    }
}

document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
    input.addEventListener("change", function() {
        const note = document.getElementById("paymentNote");

        note.textContent = this.value === "COD"
            ? "Cash on Delivery availability will be confirmed by the backend."
            : "Online payment gateway is not connected yet. Do not make a payment here.";
    });
});

placeOrderButton.addEventListener("click", async function() {
    const addressForm = document.getElementById("addressForm");

    if (!addressForm.reportValidity()) {
        return;
    }

    if (!currentCart || !getCartItems(currentCart).length) {
        showMessage("Your cart is empty.");
        return;
    }

    const paymentMethod =
        document.querySelector('input[name="paymentMethod"]:checked').value;

    if (paymentMethod === "ONLINE") {
        showMessage("Online payment is not connected yet. Please select Cash on Delivery for now.");
        return;
    }

    showMessage(
        "Checkout form is ready, but the order placement API needs to be connected.",
        false
    );
});

loadCart();
