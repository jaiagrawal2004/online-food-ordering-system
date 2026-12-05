
const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token) {
    window.location.href = "../login.html";
} else if (role && role !== "ROLE_RESTAURANT_OWNER" && role !== "ROLE_ADMIN") {
    window.location.href = "../login.html";
}

const formPanel = document.getElementById("foodFormPanel");
const foodForm = document.getElementById("foodForm");
const foodGrid = document.getElementById("foodItemsGrid");
const foodMessage = document.getElementById("foodMessage");

let foodItems = [];
let nextId = 1;

function showMessage(message) {
    foodMessage.textContent = message;
}

function openForm(item = null) {
    formPanel.hidden = false;
    foodForm.reset();

    document.getElementById("foodId").value = "";

    if (item) {
        document.getElementById("formHeading").textContent = "Edit Food Item";
        document.getElementById("foodId").value = item.id;
        document.getElementById("foodName").value = item.name;
        document.getElementById("foodPrice").value = item.price;
        document.getElementById("foodCategory").value = item.category;
        document.getElementById("foodImage").value = item.image;
        document.getElementById("foodDescription").value = item.description;
        document.getElementById("foodType").value = String(item.vegetarian);
        document.getElementById("foodSeasonal").value = String(item.seasonal);
        document.getElementById("foodAvailable").checked = item.available;
    } else {
        document.getElementById("formHeading").textContent = "Add New Food";
        document.getElementById("foodAvailable").checked = true;
    }

    formPanel.scrollIntoView({ behavior: "smooth" });
}

function closeForm() {
    formPanel.hidden = true;
    foodForm.reset();
}

function updateSummary() {
    document.getElementById("totalFoodCount").textContent = foodItems.length;

    document.getElementById("availableFoodCount").textContent =
        foodItems.filter(item => item.available).length;

    document.getElementById("unavailableFoodCount").textContent =
        foodItems.filter(item => !item.available).length;
}

function renderFoodItems() {
    const search = document.getElementById("foodSearch").value.toLowerCase();
    const filter = document.getElementById("foodFilter").value;

    const filteredItems = foodItems.filter(item => {
        const matchesSearch =
            item.name.toLowerCase().includes(search) ||
            item.category.toLowerCase().includes(search);

        const matchesFilter =
            filter === "all" ||
            (filter === "available" && item.available) ||
            (filter === "unavailable" && !item.available);

        return matchesSearch && matchesFilter;
    });

    foodGrid.innerHTML = "";

    if (filteredItems.length === 0) {
        foodGrid.innerHTML =
            '<div class="food-empty">No food items found. Click Add New Food to get started.</div>';
        updateSummary();
        return;
    }

    filteredItems.forEach(item => {
        const card = document.createElement("article");
        card.className = "food-item-card";

        const image = document.createElement("img");
        image.className = "food-item-image";
        image.src = item.image || "https://placehold.co/600x400?text=Food+Item";
        image.alt = item.name;
        image.onerror = () => {
            image.src = "https://placehold.co/600x400?text=Food+Item";
        };

        const content = document.createElement("div");
        content.className = "food-item-content";

        const top = document.createElement("div");
        top.className = "food-item-top";

        const titleArea = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = item.name;

        const category = document.createElement("p");
        category.className = "food-item-category";
        category.textContent = item.category;

        titleArea.append(title, category);

        const status = document.createElement("span");
        status.className = "food-item-status " +
            (item.available ? "available" : "unavailable");
        status.textContent = item.available ? "Available" : "Unavailable";

        top.append(titleArea, status);

        const price = document.createElement("div");
        price.className = "food-item-price";
        price.textContent = "₹" + Number(item.price).toFixed(2);

        const description = document.createElement("p");
        description.className = "food-item-description";
        description.textContent = item.description;

        const actions = document.createElement("div");
        actions.className = "food-item-actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-food";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => openForm(item));

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-food";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteFood(item.id));

        actions.append(editButton, deleteButton);
        content.append(top, price, description, actions);
        card.append(image, content);
        foodGrid.appendChild(card);
    });

    updateSummary();
}

foodForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const id = document.getElementById("foodId").value;

    const item = {
        id: id ? Number(id) : nextId++,
        name: document.getElementById("foodName").value.trim(),
        price: Number(document.getElementById("foodPrice").value),
        category: document.getElementById("foodCategory").value.trim(),
        image: document.getElementById("foodImage").value.trim(),
        description: document.getElementById("foodDescription").value.trim(),
        vegetarian: document.getElementById("foodType").value === "true",
        seasonal: document.getElementById("foodSeasonal").value === "true",
        available: document.getElementById("foodAvailable").checked
    };

    if (!item.name || !item.category || !item.description || item.price <= 0) {
        showMessage("Please enter valid food details.");
        return;
    }

    if (id) {
        foodItems = foodItems.map(food => food.id === item.id ? item : food);
        showMessage("Food item updated in this demo session.");
    } else {
        foodItems.push(item);
        showMessage("Food item added in this demo session.");
    }

    closeForm();
    renderFoodItems();
});

function deleteFood(id) {
    if (!confirm("Are you sure you want to delete this food item?")) {
        return;
    }

    foodItems = foodItems.filter(item => item.id !== id);
    renderFoodItems();
    showMessage("Food item deleted from this demo session.");
}

document.getElementById("openAddForm").addEventListener("click", () => openForm());
document.getElementById("closeForm").addEventListener("click", closeForm);
document.getElementById("cancelForm").addEventListener("click", closeForm);

document.getElementById("foodSearch").addEventListener("input", renderFoodItems);
document.getElementById("foodFilter").addEventListener("change", renderFoodItems);

document.getElementById("menuButton").addEventListener("click", () => {
    document.getElementById("ownerSidebar").classList.toggle("show");
});

document.getElementById("logoutButton").addEventListener("click", () => {
    if (typeof ApiService !== "undefined") {
        ApiService.clearToken();
    } else {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
    }

    window.location.href = "../login.html";
});

renderFoodItems();
