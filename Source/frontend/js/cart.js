
// ==========================================
// FOODIEHUB - CUSTOMER CART
// Uses your actual Spring Boot Cart APIs
// ==========================================

const cartItemsContainer = document.getElementById("cartItems");
const cartMessage = document.getElementById("cartMessage");

const cartItemCount = document.getElementById("cartItemCount");
const cartSubtotal = document.getElementById("cartSubtotal");
const deliveryFeeElement = document.getElementById("deliveryFee");
const cartTaxElement = document.getElementById("cartTax");
const cartGrandTotal = document.getElementById("cartGrandTotal");

const clearCartButton = document.getElementById("clearCartButton");
const checkoutButton = document.getElementById("checkoutButton");

let currentCart = null;

function formatPrice(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function getCartItems() {
    return Array.isArray(currentCart?.items)
        ? currentCart.items
        : [];
}

function getFoodImage(food) {
    return food?.images?.[0] ||
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500";
}

function showMessage(message, isError = true) {
    cartMessage.textContent = message;
    cartMessage.style.color = isError ? "#b42318" : "#16803c";
}

function renderEmptyCart() {
    cartItemsContainer.innerHTML = `
        <div class="empty-state">
            <h3>Your cart is empty!</h3>
            <p>Add some delicious food to get started.</p>
            <a href="restaurants.html" class="card-button">
                Explore Restaurants
            </a>
        </div>
    `;

    cartItemCount.textContent = "0 items";
    cartSubtotal.textContent = formatPrice(0);
    deliveryFeeElement.textContent = formatPrice(0);
    cartTaxElement.textContent = formatPrice(0);
    cartGrandTotal.textContent = formatPrice(0);

    clearCartButton.disabled = true;
    checkoutButton.disabled = true;
}

function renderCart() {
    const items = getCartItems();

    if (items.length === 0) {
        renderEmptyCart();
        return;
    }

    cartItemsContainer.innerHTML = "";

    let calculatedSubtotal = 0;

    items.forEach(item => {
        const food = item.food || {};

        const itemTotal = Number(
            item.totalPrice ??
            (Number(food.price || 0) * Number(item.quantity || 0))
        );

        calculatedSubtotal += itemTotal;

        const card = document.createElement("article");
        card.className = "cart-item-card";

        const image = document.createElement("img");
        image.className = "cart-food-image";
        image.src = getFoodImage(food);
        image.alt = food.name || "Food item";

        image.onerror = function () {
            image.onerror = null;
            image.src =
                "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500";
        };

        const details = document.createElement("div");
        details.className = "cart-food-details";

        const name = document.createElement("h3");
        name.textContent = food.name || "Food Item";

        const price = document.createElement("p");
        price.textContent = "Price: " + formatPrice(food.price);

        const ingredients = document.createElement("p");
        ingredients.textContent =
            item.ingredients?.length
                ? "Ingredients: " + item.ingredients.join(", ")
                : "";

        const quantityControls = document.createElement("div");
        quantityControls.className = "quantity-controls";

        const decreaseButton = document.createElement("button");
        decreaseButton.type = "button";
        decreaseButton.textContent = "−";
        decreaseButton.disabled = Number(item.quantity) <= 1;

        decreaseButton.addEventListener("click", () => {
            updateQuantity(item.id, Number(item.quantity) - 1);
        });

        const quantity = document.createElement("strong");
        quantity.textContent = item.quantity;

        const increaseButton = document.createElement("button");
        increaseButton.type = "button";
        increaseButton.textContent = "+";

        increaseButton.addEventListener("click", () => {
            updateQuantity(item.id, Number(item.quantity) + 1);
        });

        quantityControls.append(
            decreaseButton,
            quantity,
            increaseButton
        );

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-cart-button";
        removeButton.textContent = "Remove";

        removeButton.addEventListener("click", () => {
            removeCartItem(item.id);
        });

        const total = document.createElement("strong");
        total.className = "cart-item-total";
        total.textContent = formatPrice(itemTotal);

        details.append(
            name,
            price,
            ingredients,
            quantityControls,
            removeButton
        );

        card.append(image, details, total);
        cartItemsContainer.appendChild(card);
    });

    cartItemCount.textContent =
        `${items.length} item(s) in your cart`;

    // Cart total from backend, with subtotal as fallback
    const backendTotal = Number(currentCart.total);

    const subtotal = Number.isFinite(backendTotal)
        ? backendTotal
        : calculatedSubtotal;

    cartSubtotal.textContent = formatPrice(subtotal);

    // Delivery and tax are not yet configured in your shared backend.
    // Keep them zero until actual charges are implemented.
    const deliveryFee = 0;
    const tax = 0;

    deliveryFeeElement.textContent = formatPrice(deliveryFee);
    cartTaxElement.textContent = formatPrice(tax);
    cartGrandTotal.textContent =
        formatPrice(subtotal + deliveryFee + tax);

    clearCartButton.disabled = false;
    checkoutButton.disabled = false;
}

// ==========================================
// LOAD CART
// GET /api/cart/
// ==========================================

async function loadCart() {
    cartMessage.textContent = "";

    cartItemsContainer.innerHTML =
        '<div class="loading-card">Loading your cart...</div>';

    if (!ApiService.getToken()) {
        renderLoginRequired();
        return;
    }

    try {
        currentCart = await ApiService.get("/api/cart/");

        renderCart();

        // Ask backend to calculate its current cart total.
        if (currentCart?.id && getCartItems().length > 0) {
            try {
                const total = await ApiService.get(
                    `/api/cart/total?cartId=${encodeURIComponent(currentCart.id)}`
                );

                if (typeof total === "number") {
                    currentCart.total = total;
                    cartSubtotal.textContent = formatPrice(total);
                    cartGrandTotal.textContent = formatPrice(total);
                }
            } catch (totalError) {
                console.warn("Cart total API:", totalError.message);
            }
        }

    } catch (error) {
        cartItemsContainer.innerHTML =
            '<div class="empty-state">Unable to load your cart.</div>';

        showMessage(error.message);
        console.error("Cart API Error:", error);
    }
}

function renderLoginRequired() {
    cartItemsContainer.innerHTML = `
        <div class="empty-state">
            <h3>Please login to view your cart.</h3>
            <a href="../login.html" class="card-button">
                Login Now
            </a>
        </div>
    `;

    cartItemCount.textContent = "Login required";
    cartSubtotal.textContent = formatPrice(0);
    deliveryFeeElement.textContent = formatPrice(0);
    cartTaxElement.textContent = formatPrice(0);
    cartGrandTotal.textContent = formatPrice(0);

    clearCartButton.disabled = true;
    checkoutButton.disabled = true;
}

// ==========================================
// UPDATE QUANTITY
// PUT /api/cart-item/update
// ==========================================

async function updateQuantity(cartItemId, quantity) {
    if (quantity < 1) return;

    try {
        await ApiService.put("/api/cart-item/update", {
            cartItemId: cartItemId,
            quantity: quantity
        });

        await loadCart();

    } catch (error) {
        showMessage("Unable to update quantity: " + error.message);
    }
}

// ==========================================
// REMOVE ITEM
// DELETE /api/cart-item/{id}/remove
// ==========================================

async function removeCartItem(cartItemId) {
    const confirmed = confirm(
        "Are you sure you want to remove this item?"
    );

    if (!confirmed) return;

    try {
        await ApiService.delete(
            `/api/cart-item/${encodeURIComponent(cartItemId)}/remove`
        );

        showMessage("Item removed successfully.", false);
        await loadCart();

    } catch (error) {
        showMessage("Unable to remove item: " + error.message);
    }
}

// ==========================================
// CLEAR CART
// PUT /api/cart/clear
// ==========================================

async function clearCart() {
    if (!confirm("Are you sure you want to clear your cart?")) {
        return;
    }

    try {
        await ApiService.put("/api/cart/clear", {});

        currentCart = null;

        showMessage("Cart cleared successfully.", false);
        renderEmptyCart();

    } catch (error) {
        showMessage("Unable to clear cart: " + error.message);
    }
}

// ==========================================
// CHECKOUT
// ==========================================

function proceedToCheckout() {
    if (getCartItems().length === 0) {
        showMessage("Your cart is empty.");
        return;
    }

    window.location.href = "checkout.html";
}

// ==========================================
// BUTTON EVENTS
// ==========================================

clearCartButton.addEventListener("click", clearCart);

checkoutButton.addEventListener("click", proceedToCheckout);

// Initial load
loadCart();
