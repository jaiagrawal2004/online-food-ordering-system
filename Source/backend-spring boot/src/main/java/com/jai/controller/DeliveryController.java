
package com.jai.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.OrderException;
import com.jai.Exception.UserException;
import com.jai.domain.USER_ROLE;
import com.jai.model.DeliveryAssignment;
import com.jai.model.Order;
import com.jai.model.User;
import com.jai.service.DeliveryService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/delivery")
public class DeliveryController {

    private final DeliveryService deliveryService;
    private final UserService userService;

    public DeliveryController(
            DeliveryService deliveryService,
            UserService userService) {
        this.deliveryService = deliveryService;
        this.userService = userService;
    }

    // Verify logged-in delivery partner
    private User getDeliveryPartner(String jwt)
            throws UserException, OrderException {

        if (jwt == null || jwt.isBlank()) {
            throw new OrderException("Authorization token is required");
        }

        User user = userService.findUserProfileByJwt(jwt);

        if (user == null) {
            throw new OrderException("User not found");
        }

        if (user.getRole() != USER_ROLE.ROLE_DELIVERY_PARTNER) {
            throw new OrderException(
                    "Access denied. Delivery partner only.");
        }

        return user;
    }

    // GET AVAILABLE ORDERS
    @GetMapping("/available-orders")
    public ResponseEntity<List<Order>> getAvailableOrders(
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        getDeliveryPartner(jwt);

        return ResponseEntity.ok(
                deliveryService.getAvailableOrders());
    }

    // GET MY ASSIGNED ORDERS
    @GetMapping("/my-orders")
    public ResponseEntity<List<DeliveryAssignment>> getMyOrders(
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        User partner = getDeliveryPartner(jwt);

        return ResponseEntity.ok(
                deliveryService.getMyAssignments(partner.getId()));
    }

    // ACCEPT ORDER
    @PostMapping("/accept/{orderId}")
    public ResponseEntity<DeliveryAssignment> acceptOrder(
            @PathVariable Long orderId,
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        User partner = getDeliveryPartner(jwt);

        DeliveryAssignment assignment =
                deliveryService.acceptOrder(orderId, partner);

        return ResponseEntity.ok(assignment);
    }

    // UPDATE DELIVERY STATUS
    @PutMapping("/assignment/{assignmentId}/status")
    public ResponseEntity<DeliveryAssignment> updateStatus(
            @PathVariable Long assignmentId,
            @RequestParam String status,
            @RequestHeader("Authorization") String jwt)
            throws UserException, OrderException {

        User partner = getDeliveryPartner(jwt);

        DeliveryAssignment assignment =
                deliveryService.updateDeliveryStatus(
                        assignmentId,
                        partner.getId(),
                        status);

        return ResponseEntity.ok(assignment);
    }
}
