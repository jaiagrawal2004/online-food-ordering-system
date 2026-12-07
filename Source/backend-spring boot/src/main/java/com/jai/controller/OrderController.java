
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
    // CUSTOMER: GET OWN ORDERS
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
    // ADMIN: GET ALL ORDERS
    // ==========================================

    @GetMapping("/admin/orders")
    public ResponseEntity<List<Order>> getAllOrdersForAdmin() {

        List<Order> orders =
                orderRepository.findAllOrdersForAdmin();

        return ResponseEntity.ok(orders);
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

        // Verify order belongs to this owner's restaurant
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

        // Only restaurant-managed statuses are allowed
        if (!newStatus.equals("CONFIRMED")
                && !newStatus.equals("REJECTED")
                && !newStatus.equals("PREPARING")
                && !newStatus.equals("READY_FOR_PICKUP")) {

            throw new OrderException(
                    "Allowed statuses: CONFIRMED, REJECTED, "
                    + "PREPARING, READY_FOR_PICKUP");
        }

        // Validate status transitions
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
                        "This order cannot be rejected at its current stage");
            }

        } else if ("PREPARING".equals(newStatus)) {

            if (!"CONFIRMED".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Only confirmed orders can be prepared");
            }

        } else if ("READY_FOR_PICKUP".equals(newStatus)) {

            if (!"PREPARING".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Order must be preparing before it is ready for pickup");
            }
        }

        Order updatedOrder =
                orderService.updateOrder(orderId, newStatus);

        return ResponseEntity.ok(updatedOrder);
    }

    // ==========================================
    // VALIDATE RESTAURANT OWNER
    // ==========================================

    private void validateRestaurantOwner(User user)
            throws OrderException {

        if (user == null
                || user.getRole() != USER_ROLE.ROLE_RESTAURANT_OWNER) {

            throw new OrderException(
                    "Only restaurant owners can access this resource");
        }
    }
}
