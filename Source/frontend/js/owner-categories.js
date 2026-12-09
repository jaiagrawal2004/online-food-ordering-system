
document.addEventListener("DOMContentLoaded", () => {

    const API = "/api/owner/categories";

    const categoryContainer =
        document.getElementById("categoryContainer");

    const totalCategories =
        document.getElementById("totalCategories");

    const loading = document.getElementById("loading");

    const emptyState =
        document.getElementById("emptyState");

    const errorMessage =
        document.getElementById("errorMessage");

    const searchInput =
        document.getElementById("searchInput");

    const modal =
        document.getElementById("categoryModal");

    const categoryForm =
        document.getElementById("categoryForm");

    const categoryName =
        document.getElementById("categoryName");

    const modalTitle =
        document.getElementById("modalTitle");

    const modalSubtitle =
        document.getElementById("modalSubtitle");

    const saveBtn =
        document.getElementById("saveBtn");

    const formError =
        document.getElementById("formError");

    let categories = [];
    let editingCategoryId = null;

    // CHECK LOGIN
    function checkLogin() {
        const token = ApiService.getToken();

        if (!token) {
            alert("Please login first.");
            window.location.href = "../login.html";
            return false;
        }

        return true;
    }

    // ERROR MESSAGE
    function getErrorMessage(error) {
        return error?.message || "Something went wrong. Please try again.";
    }

    // LOAD CATEGORIES
    async function loadCategories() {

        if (!checkLogin()) return;

        loading.hidden = false;
        errorMessage.hidden = true;
        emptyState.hidden = true;
        categoryContainer.innerHTML = "";

        try {
            const response = await ApiService.get(API);

            categories = Array.isArray(response)
                ? response
                : [];

            renderCategories();

        } catch (error) {
            console.error("Load categories error:", error);

            errorMessage.textContent = getErrorMessage(error);
            errorMessage.hidden = false;

        } finally {
            loading.hidden = true;
        }
    }

    // RENDER CATEGORIES
    function renderCategories() {

        const keyword = searchInput.value
            .trim()
            .toLowerCase();

        const filteredCategories = categories.filter(category =>
            (category.name || "").toLowerCase().includes(keyword)
        );

        totalCategories.textContent = categories.length;

        categoryContainer.innerHTML = "";

        if (filteredCategories.length === 0) {
            emptyState.hidden = false;

            const heading = emptyState.querySelector("h3");
            const description = emptyState.querySelector("p");

            if (categories.length === 0) {
                heading.textContent = "No Categories Found";
                description.textContent =
                    "Add your first category to organize your food menu.";
            } else {
                heading.textContent = "No Matching Categories";
                description.textContent =
                    "Try searching with another category name.";
            }

            return;
        }

        emptyState.hidden = true;

        filteredCategories.forEach(category => {

            const card = document.createElement("div");
            card.className = "category-card";

            const top = document.createElement("div");
            top.className = "category-card-top";

            const icon = document.createElement("div");
            icon.className = "category-icon";
            icon.textContent = "🍽️";

            const id = document.createElement("span");
            id.className = "category-id";
            id.textContent = "ID: " + category.id;

            top.append(icon, id);

            const name = document.createElement("h3");
            name.textContent = category.name || "Unnamed Category";

            const actions = document.createElement("div");
            actions.className = "category-actions";

            const editButton = document.createElement("button");
            editButton.className = "edit-btn";
            editButton.textContent = "✏️ Edit";
            editButton.addEventListener("click", () => {
                openEditModal(category);
            });

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-btn";
            deleteButton.textContent = "🗑️ Delete";
            deleteButton.addEventListener("click", () => {
                deleteCategory(category.id, category.name);
            });

            actions.append(editButton, deleteButton);

            card.append(top, name, actions);

            categoryContainer.appendChild(card);
        });
    }

    // OPEN ADD MODAL
    function openAddModal() {

        editingCategoryId = null;

        modalTitle.textContent = "Add Category";
        modalSubtitle.textContent =
            "Create a new food category.";

        saveBtn.textContent = "Save Category";

        categoryForm.reset();
        formError.textContent = "";

        modal.classList.add("show");
        categoryName.focus();
    }

    // OPEN EDIT MODAL
    function openEditModal(category) {

        editingCategoryId = category.id;

        modalTitle.textContent = "Edit Category";
        modalSubtitle.textContent =
            "Update your category name.";

        saveBtn.textContent = "Update Category";

        categoryName.value = category.name || "";
        formError.textContent = "";

        modal.classList.add("show");
        categoryName.focus();
    }

    // CLOSE MODAL
    function closeModal() {
        modal.classList.remove("show");
        categoryForm.reset();
        formError.textContent = "";
        editingCategoryId = null;
    }

    // SAVE CATEGORY
    async function saveCategory(event) {

        event.preventDefault();

        const name = categoryName.value.trim();

        formError.textContent = "";

        if (!name) {
            formError.textContent = "Please enter category name.";
            return;
        }

        if (name.length > 100) {
            formError.textContent =
                "Category name cannot exceed 100 characters.";
            return;
        }

        const duplicate = categories.some(category =>
            category.name?.trim().toLowerCase() === name.toLowerCase()
            && category.id !== editingCategoryId
        );

        if (duplicate) {
            formError.textContent =
                "This category already exists.";
            return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";

        try {

            if (editingCategoryId !== null) {

                await ApiService.put(
                    `${API}/${editingCategoryId}`,
                    { name: name }
                );

                alert("Category updated successfully!");

            } else {

                await ApiService.post(
                    API,
                    { name: name }
                );

                alert("Category added successfully!");
            }

            closeModal();
            await loadCategories();

        } catch (error) {

            console.error("Save category error:", error);

            formError.textContent = getErrorMessage(error);

        } finally {

            saveBtn.disabled = false;

            saveBtn.textContent =
                editingCategoryId !== null
                    ? "Update Category"
                    : "Save Category";
        }
    }

    // DELETE CATEGORY
    async function deleteCategory(id, name) {

        const confirmed = confirm(
            `Are you sure you want to delete "${name}"?\n\n` +
            "If food items are linked to this category, deletion will be blocked."
        );

        if (!confirmed) return;

        try {

            await ApiService.delete(`${API}/${id}`);

            alert("Category deleted successfully!");

            await loadCategories();

        } catch (error) {

            console.error("Delete category error:", error);

            alert(
                "Unable to delete category.\n\n" +
                getErrorMessage(error) +
                "\n\nIf food items are linked, move them to another category first."
            );
        }
    }

    // EVENT LISTENERS

    document.getElementById("openAddModal")
        .addEventListener("click", openAddModal);

    document.getElementById("emptyAddBtn")
        .addEventListener("click", openAddModal);

    document.getElementById("closeModal")
        .addEventListener("click", closeModal);

    document.getElementById("cancelBtn")
        .addEventListener("click", closeModal);

    document.getElementById("refreshBtn")
        .addEventListener("click", loadCategories);

    searchInput.addEventListener("input", renderCategories);

    categoryForm.addEventListener("submit", saveCategory);

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeModal();
        }
    });

    // INITIAL LOAD
    loadCategories();

});
