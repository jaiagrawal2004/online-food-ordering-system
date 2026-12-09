
package com.jai.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.CartException;
import com.jai.Exception.OrderException;
import com.jai.Exception.RestaurantException;
import com.jai.Exception.UserException;
import com.jai.domain.USER_ROLE;
import com.jai.model.Order;
import com.jai.model.PaymentResponse;
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.repository.OrderRepository;
import com.jai.repository.RestaurantRepository;
import com.jai.request.CreateOrderRequest;
import com.jai.request.RazorpayPaymentVerificationRequest;
import com.jai.service.OrderService;
import com.jai.service.PaymentService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api")
public class OrderController {

    private final OrderService orderService;
    private final UserService userService;
    private final PaymentService paymentService;
    private final RestaurantRepository restaurantRepository;
    private final OrderRepository orderRepository;

    public OrderController(
            OrderService orderService,
            UserService userService,
            PaymentService paymentService,
            RestaurantRepository restaurantRepository,
            OrderRepository orderRepository) {

        this.orderService = orderService;
        this.userService = userService;
        this.paymentService = paymentService;
        this.restaurantRepository = restaurantRepository;
        this.orderRepository = orderRepository;
    }

    // ==========================================
    // CUSTOMER: CREATE ORDER
    // ==========================================

    @PostMapping("/order")
    public ResponseEntity<PaymentResponse> createOrder(
            @RequestBody CreateOrderRequest order,
            @RequestHeader("Authorization") String jwt)
            throws UserException, RestaurantException,
            CartException, OrderException {

        if (order == null) {
            throw new OrderException(
                    "Please provide valid request body");
        }

        User user = userService.findUserProfileByJwt(jwt);

        if (user.getRole() != USER_ROLE.ROLE_CUSTOMER) {
            throw new OrderException(
                    "Only customers can create orders");
        }

        PaymentResponse response =
                orderService.createOrder(order, user);

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // CUSTOMER: VERIFY RAZORPAY PAYMENT
    // ==========================================

    @PostMapping("/payment/verify")
    public ResponseEntity<PaymentResponse> verifyPayment(
            @RequestBody RazorpayPaymentVerificationRequest request,
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        User user = userService.findUserProfileByJwt(jwt);

        if (user.getRole() != USER_ROLE.ROLE_CUSTOMER) {
            throw new OrderException(
                    "Only customers can verify their payments");
        }

        PaymentResponse response =
                paymentService.verifyRazorpayPayment(request, user);

        return ResponseEntity.ok(response);
    }

    // ==========================================
    // CUSTOMER: GET ALL OWN ORDERS
    // ==========================================

    @GetMapping("/order/user")
    public ResponseEntity<List<Order>> getAllUserOrders(
            @RequestHeader("Authorization") String jwt)
            throws OrderException, UserException {

        User user = userService.findUserProfileByJwt(jwt);

        if (user.getRole() != USER_ROLE.ROLE_CUSTOMER) {
            throw new OrderException(
                    "Only customers can access customer orders");
        }

        if (user.getId() == null) {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        List<Order> userOrders =
                orderService.getUserOrders(user.getId());

        return ResponseEntity.ok(userOrders);
    }

    // ==========================================
    // CUSTOMER: TRACK SINGLE ORDER
    // ==========================================

    @GetMapping("/order/{orderId}")
    public ResponseEntity<Order> trackOrder(
            @PathVariable Long orderId,
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        User user = userService.findUserProfileByJwt(jwt);

        if (user.getRole() != USER_ROLE.ROLE_CUSTOMER) {
            throw new OrderException(
                    "Only customers can track their orders");
        }

        if (orderId == null) {
            throw new OrderException("Order ID is required");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new OrderException(
                                "Order not found with id " + orderId));

        if (order.getCustomer() == null
                || order.getCustomer().getId() == null
                || !user.getId().equals(order.getCustomer().getId())) {

            throw new OrderException(
                    "You are not authorized to track this order");
        }

        return ResponseEntity.ok(order);
    }

    // ==========================================
    // CUSTOMER: CANCEL OWN ORDER
    // ==========================================

    @PutMapping("/order/{orderId}/cancel")
    public ResponseEntity<String> cancelOrder(
            @PathVariable Long orderId,
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        User user = userService.findUserProfileByJwt(jwt);

        if (user.getRole() != USER_ROLE.ROLE_CUSTOMER) {
            throw new OrderException(
                    "Only customers can cancel orders");
        }

        if (orderId == null) {
            throw new OrderException("Order ID is required");
        }

        orderService.cancelOrder(orderId, user.getId());

        return ResponseEntity.ok(
                "Order cancelled successfully");
    }

    // ==========================================
    // ADMIN: GET ALL ORDERS
    // ==========================================

    @GetMapping("/admin/orders")
    public ResponseEntity<List<Order>> getAllOrdersForAdmin(
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        User admin = userService.findUserProfileByJwt(jwt);

        validateAdmin(admin);

        List<Order> orders =
                orderRepository.findAllOrdersForAdmin();

        return ResponseEntity.ok(orders);
    }

    // ==========================================
    // ADMIN: UPDATE ANY ORDER STATUS
    // ==========================================

    @PutMapping("/admin/orders/{orderId}/status")
    public ResponseEntity<Order> updateOrderStatusByAdmin(
            @PathVariable Long orderId,
            @RequestParam String status,
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        User admin = userService.findUserProfileByJwt(jwt);

        validateAdmin(admin);

        if (orderId == null) {
            throw new OrderException("Order ID is required");
        }

        if (status == null || status.isBlank()) {
            throw new OrderException("Order status is required");
        }

        String newStatus = status.trim().toUpperCase();

        List<String> allowedStatuses = List.of(
                "CONFIRMED",
                "REJECTED",
                "PREPARING",
                "READY_FOR_PICKUP",
                "COMPLETED"
        );

        if (!allowedStatuses.contains(newStatus)) {
            throw new OrderException(
                    "Invalid status. Allowed statuses: "
                            + allowedStatuses);
        }

        Order existingOrder = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new OrderException("Order not found"));

        String currentStatus = existingOrder.getOrderStatus();

        if ("CANCELLED".equalsIgnoreCase(currentStatus)
                || "DELIVERED".equalsIgnoreCase(currentStatus)
                || "COMPLETED".equalsIgnoreCase(currentStatus)
                || "REJECTED".equalsIgnoreCase(currentStatus)) {

            throw new OrderException(
                    "This order is already in a final status");
        }

        if ("CONFIRMED".equals(newStatus)) {

            if (!"PLACED".equalsIgnoreCase(currentStatus)
                    && !"PENDING".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Only placed or pending orders can be confirmed");
            }

        } else if ("REJECTED".equals(newStatus)) {

            if (!"PLACED".equalsIgnoreCase(currentStatus)
                    && !"PENDING".equalsIgnoreCase(currentStatus)
                    && !"CONFIRMED".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "This order cannot be rejected at current stage");
            }

        } else if ("PREPARING".equals(newStatus)) {

            if (!"CONFIRMED".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Only confirmed orders can be prepared");
            }

        } else if ("READY_FOR_PICKUP".equals(newStatus)) {

            if (!"PREPARING".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Order must be preparing before ready for pickup");
            }

        } else if ("COMPLETED".equals(newStatus)) {

            if (!"READY_FOR_PICKUP".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Order must be ready for pickup before completion");
            }
        }

        Order updatedOrder =
                orderService.updateOrder(orderId, newStatus);

        return ResponseEntity.ok(updatedOrder);
    }

    // ==========================================
    // OWNER: GET OWN RESTAURANT ORDERS
    // ==========================================

    @GetMapping("/owner/orders")
    public ResponseEntity<List<Order>> getRestaurantOrders(
            @RequestHeader("Authorization") String jwt)
            throws UserException, RestaurantException, OrderException {

        User owner = userService.findUserProfileByJwt(jwt);

        validateRestaurantOwner(owner);

        Restaurant restaurant =
                restaurantRepository.findByOwnerId(owner.getId());

        if (restaurant == null) {
            throw new RestaurantException(
                    "No restaurant found for this owner");
        }

        List<Order> orders =
                orderService.getOrdersOfRestaurant(
                        restaurant.getId(), null);

        return ResponseEntity.ok(orders);
    }

    // ==========================================
    // OWNER: UPDATE OWN RESTAURANT ORDER STATUS
    // ==========================================

    @PutMapping("/owner/orders/{orderId}/status")
    public ResponseEntity<Order> updateRestaurantOrderStatus(
            @PathVariable Long orderId,
            @RequestParam String status,
            @RequestHeader("Authorization") String jwt)
            throws UserException, RestaurantException, OrderException {

        if (orderId == null) {
            throw new OrderException("Order ID is required");
        }

        if (status == null || status.isBlank()) {
            throw new OrderException("Order status is required");
        }

        User owner = userService.findUserProfileByJwt(jwt);

        validateRestaurantOwner(owner);

        Restaurant restaurant =
                restaurantRepository.findByOwnerId(owner.getId());

        if (restaurant == null) {
            throw new RestaurantException(
                    "No restaurant found for this owner");
        }

        List<Order> restaurantOrders =
                orderService.getOrdersOfRestaurant(
                        restaurant.getId(), null);

        Order requestedOrder = restaurantOrders.stream()
                .filter(order -> orderId.equals(order.getId()))
                .findFirst()
                .orElseThrow(() ->
                        new OrderException(
                                "You are not allowed to update this order"));

        String newStatus = status.trim().toUpperCase();

        String currentStatus = requestedOrder.getOrderStatus();

        // Owner allowed statuses
        if (!newStatus.equals("CONFIRMED")
                && !newStatus.equals("REJECTED")
                && !newStatus.equals("PREPARING")
                && !newStatus.equals("READY_FOR_PICKUP")
                && !newStatus.equals("COMPLETED")) {

            throw new OrderException(
                    "Allowed statuses: CONFIRMED, REJECTED, "
                            + "PREPARING, READY_FOR_PICKUP, COMPLETED");
        }

        // CONFIRMED
        if ("CONFIRMED".equals(newStatus)) {

            if (!"PLACED".equalsIgnoreCase(currentStatus)
                    && !"PENDING".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Only placed or pending orders can be confirmed");
            }

        // REJECTED
        } else if ("REJECTED".equals(newStatus)) {

            if (!"PLACED".equalsIgnoreCase(currentStatus)
                    && !"PENDING".equalsIgnoreCase(currentStatus)
                    && !"CONFIRMED".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "This order cannot be rejected at its current stage");
            }

        // PREPARING
        } else if ("PREPARING".equals(newStatus)) {

            if (!"CONFIRMED".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Only confirmed orders can be prepared");
            }

        // READY FOR PICKUP
        } else if ("READY_FOR_PICKUP".equals(newStatus)) {

            if (!"PREPARING".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Order must be preparing before it is ready for pickup");
            }

        // COMPLETED
        } else if ("COMPLETED".equals(newStatus)) {

            if (!"READY_FOR_PICKUP".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Order must be ready for pickup before completion");
            }
        }

        Order updatedOrder =
                orderService.updateOrder(orderId, newStatus);

        return ResponseEntity.ok(updatedOrder);
    }

    // ==========================================
    // ROLE VALIDATION
    // ==========================================

    private void validateAdmin(User user)
            throws OrderException {

        if (user == null
                || user.getRole() != USER_ROLE.ROLE_ADMIN) {

            throw new OrderException(
                    "Only administrators can access this resource");
        }
    }

    private void validateRestaurantOwner(User user)
            throws OrderException {

        if (user == null
                || user.getRole() != USER_ROLE.ROLE_RESTAURANT_OWNER) {

            throw new OrderException(
                    "Only restaurant owners can access this resource");
        }
    }
}
