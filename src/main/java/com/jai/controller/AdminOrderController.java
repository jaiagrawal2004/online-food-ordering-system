
package com.jai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.OrderException;
import com.jai.Exception.RestaurantException;
import com.jai.model.Order;
import com.jai.repository.OrderRepository;
import com.jai.service.OrderService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/admin")
public class AdminOrderController {

    @Autowired
    private OrderService orderService;

    @Autowired
    private UserService userService;

    @Autowired
    private OrderRepository orderRepository;

    // ==========================================
    // ADMIN: CANCEL ORDER
    // ==========================================

    @DeleteMapping("/order/{orderId}")
    public ResponseEntity<String> deleteOrder(
            @PathVariable Long orderId) throws OrderException {

        if (orderId == null) {
            return ResponseEntity.badRequest()
                    .body("Order ID is required");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new OrderException(
                                "Order not found with id: " + orderId));

        if (order.getCustomer() == null
                || order.getCustomer().getId() == null) {

            throw new OrderException(
                    "Order customer information not found");
        }

        // Soft cancellation using existing service validation.
        orderService.cancelOrder(
                orderId,
                order.getCustomer().getId()
        );

        return ResponseEntity.ok(
                "Order cancelled successfully. Order ID: " + orderId);
    }

    // ==========================================
    // ADMIN: GET RESTAURANT ORDERS
    // ==========================================

    @GetMapping("/order/restaurant/{restaurantId}")
    public ResponseEntity<List<Order>> getAllRestaurantOrders(
            @PathVariable Long restaurantId,
            @RequestParam(required = false) String order_status)
            throws OrderException, RestaurantException {

        if (restaurantId == null) {
            return ResponseEntity.badRequest().build();
        }

        List<Order> orders =
                orderService.getOrdersOfRestaurant(
                        restaurantId,
                        order_status
                );

        return ResponseEntity.ok(orders);
    }

    // ==========================================
    // ADMIN: UPDATE ORDER STATUS
    // ==========================================

    @PutMapping("/orders/{orderId}/{orderStatus}")
    public ResponseEntity<Order> updateOrders(
            @PathVariable Long orderId,
            @PathVariable String orderStatus)
            throws OrderException {

        if (orderId == null) {
            throw new OrderException("Order ID is required");
        }

        if (orderStatus == null || orderStatus.isBlank()) {
            throw new OrderException("Order status is required");
        }

        String newStatus = orderStatus.trim().toUpperCase();

        List<String> allowedStatuses = List.of(
                "CONFIRMED",
                "REJECTED",
                "PREPARING",
                "READY_FOR_PICKUP",
                "COMPLETED"
        );

        if (!allowedStatuses.contains(newStatus)) {
            throw new OrderException(
                    "Invalid order status. Allowed statuses: "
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
}
