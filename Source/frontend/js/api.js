
const API_BASE_URL = "http://localhost:5454";

// ==========================================
// FOODIEHUB API ENDPOINTS
// ==========================================

const API = {
    signin: "/auth/signin",
    signup: "/auth/signup",

    restaurants: "/api/restaurants",
    restaurantSearch: "/api/restaurants/search",

    foods: "/api/food",
    foodSearch: "/api/food/search",

    cart: "/api/cart/",
    addCart: "/api/cart/add",
    updateCart: "/api/cart-item/update",
    removeCartItem: "/api/cart-item/{id}/remove",
    cartTotal: "/api/cart/total",
    clearCart: "/api/cart/clear"
};

// ==========================================
// API SERVICE
// ==========================================

const ApiService = {

    getToken() {
        return sessionStorage.getItem("token");
    },

    setToken(token) {
        sessionStorage.setItem("token", token);
    },

    clearToken() {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
    },

    async request(endpoint, options = {}) {

        const headers = {
            ...options.headers
        };

        // JSON Content-Type only when request has a body
        if (options.body) {
            headers["Content-Type"] = "application/json";
        }

        // JWT Authentication
        const token = this.getToken();

        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        let response;

        try {

            response = await fetch(
                `${API_BASE_URL}${endpoint}`,
                {
                    ...options,
                    headers
                }
            );

        } catch (error) {

            throw new Error(
                "Backend connection failed. Please check Spring Boot server and CORS configuration."
            );
        }

        // Handle HTTP errors
        if (!response.ok) {

            const message = await response.text();

            if (response.status === 401) {
                throw new Error(
                    message || "Unauthorized. Please login again."
                );
            }

            if (response.status === 403) {
                throw new Error(
                    message || "You do not have permission for this action."
                );
            }

            throw new Error(
                message || `API Error: ${response.status}`
            );
        }

        // Empty response
        if (response.status === 204) {
            return null;
        }

        // Read response
        const contentType =
            response.headers.get("content-type") || "";

        if (contentType.includes("application/json")) {
            return response.json();
        }

        const text = await response.text();

        return text || null;
    },

    // GET
    get(endpoint) {
        return this.request(endpoint, {
            method: "GET"
        });
    },

    // POST
    post(endpoint, data) {
        return this.request(endpoint, {
            method: "POST",
            body: JSON.stringify(data)
        });
    },

    // PUT
    put(endpoint, data) {
        return this.request(endpoint, {
            method: "PUT",
            body: JSON.stringify(data)
        });
    },

        // DELETE
    delete(endpoint) {
        return this.request(endpoint, {
            method: "DELETE"
        });
    },

    // PATCH
    patch(endpoint, data) {
        return this.request(endpoint, {
            method: "PATCH",
            body: JSON.stringify(data)
        });
    }

};
