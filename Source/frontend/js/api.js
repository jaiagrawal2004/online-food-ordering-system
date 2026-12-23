
/* =====================================================
   FOODIEHUB - CENTRAL API SERVICE
   Backend: Spring Boot
   Base URL: http://localhost:5454
===================================================== */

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

    // GET JWT TOKEN
    getToken() {
        return sessionStorage.getItem("token");
    },

    // SAVE JWT TOKEN
    setToken(token) {
        if (!token) {
            throw new Error("Invalid authentication token.");
        }

        sessionStorage.setItem("token", token);
    },

    // CLEAR JWT TOKEN
    clearToken() {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
    },

    // ======================================
    // CENTRAL REQUEST HANDLER
    // ======================================

    async request(endpoint, options = {}) {

        const headers = {
            Accept: "application/json",
            ...options.headers
        };

        const body = options.body;

        // Handle JSON and FormData separately
        if (body !== undefined && body !== null) {

            if (body instanceof FormData) {
                // Browser automatically sets multipart boundary.
                delete headers["Content-Type"];
            } else if (
                typeof body === "string" &&
                !headers["Content-Type"]
            ) {
                headers["Content-Type"] = "application/json";
            }
        }

        // JWT AUTHENTICATION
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

            console.error("Network error:", error);

            throw new Error(
                "Backend connection failed. Check Spring Boot server, API URL and CORS configuration."
            );
        }

        // ==================================
        // HANDLE HTTP ERRORS
        // ==================================

        if (!response.ok) {

            const errorText = await response.text();

            let errorMessage = errorText;

            try {
                const errorJson = JSON.parse(errorText);

                errorMessage =
                    errorJson.message ||
                    errorJson.error ||
                    errorJson.detail ||
                    errorText;

            } catch {
                // Response was not JSON.
            }

            if (response.status === 401) {
                throw new Error(
                    errorMessage || "Unauthorized. Please login again."
                );
            }

            if (response.status === 403) {
                throw new Error(
                    errorMessage || "You do not have permission for this action."
                );
            }

            if (response.status === 404) {
                throw new Error(
                    errorMessage || "Requested API endpoint was not found."
                );
            }

            throw new Error(
                errorMessage || `API Error: ${response.status}`
            );
        }

        // ==================================
        // HANDLE EMPTY RESPONSE
        // ==================================

        if (
            response.status === 204 ||
            response.status === 205
        ) {
            return null;
        }

        // ==================================
        // HANDLE RESPONSE DATA
        // ==================================

        const contentType =
            response.headers.get("content-type") || "";

        const responseText = await response.text();

        if (!responseText) {
            return null;
        }

        if (contentType.includes("application/json")) {
            try {
                return JSON.parse(responseText);
            } catch {
                throw new Error(
                    "Invalid JSON response received from backend."
                );
            }
        }

        return responseText;
    },

    // ======================================
    // GET REQUEST
    // ======================================

    get(endpoint) {
        return this.request(endpoint, {
            method: "GET"
        });
    },

    // ======================================
    // POST REQUEST
    // ======================================

    post(endpoint, data) {
        return this.request(endpoint, {
            method: "POST",
            body: data instanceof FormData
                ? data
                : JSON.stringify(data)
        });
    },

    // ======================================
    // PUT REQUEST
    // ======================================

    put(endpoint, data) {
        return this.request(endpoint, {
            method: "PUT",
            body: data instanceof FormData
                ? data
                : JSON.stringify(data)
        });
    },

    // ======================================
    // DELETE REQUEST
    // ======================================

    delete(endpoint) {
        return this.request(endpoint, {
            method: "DELETE"
        });
    },

    // ======================================
    // PATCH REQUEST
    // ======================================

    patch(endpoint, data) {
        return this.request(endpoint, {
            method: "PATCH",
            body: data instanceof FormData
                ? data
                : JSON.stringify(data)
        });
    }

};
// Make API service globally accessible
window.ApiService = ApiService;
window.API = API;
window.API_BASE_URL = API_BASE_URL;