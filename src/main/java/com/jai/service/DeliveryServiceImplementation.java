
package com.jai.service;

import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jai.Exception.OrderException;
import com.jai.domain.USER_ROLE;
import com.jai.model.DeliveryAssignment;
import com.jai.model.Order;
import com.jai.model.User;
import com.jai.repository.DeliveryAssignmentRepository;
import com.jai.repository.OrderRepository;

@Service
public class DeliveryServiceImplementation implements DeliveryService {

    private final DeliveryAssignmentRepository assignmentRepository;
    private final OrderRepository orderRepository;

    public DeliveryServiceImplementation(
            DeliveryAssignmentRepository assignmentRepository,
            OrderRepository orderRepository) {

        this.assignmentRepository = assignmentRepository;
        this.orderRepository = orderRepository;
    }

    // ================= AVAILABLE ORDERS =================

    @Override
    public List<Order> getAvailableOrders() {

        return orderRepository.findAll()
                .stream()
                .filter(order ->
                        "READY_FOR_PICKUP".equalsIgnoreCase(
                                order.getOrderStatus()))
                .filter(order ->
                        !assignmentRepository.existsByOrder_Id(
                                order.getId()))
                .collect(Collectors.toList());
    }

    // ================= MY ASSIGNMENTS =================

    @Override
    public List<DeliveryAssignment> getMyAssignments(
            Long deliveryPartnerId) {

        if (deliveryPartnerId == null) {
            throw new IllegalArgumentException(
                    "Delivery partner ID is required");
        }

        return assignmentRepository
                .findByDeliveryPartner_IdOrderByAssignedAtDesc(
                        deliveryPartnerId);
    }

    // ================= ACCEPT ORDER =================

    @Override
    @Transactional
    public DeliveryAssignment acceptOrder(
            Long orderId,
            User deliveryPartner) throws OrderException {

        if (orderId == null) {
            throw new OrderException("Order ID is required");
        }

        if (deliveryPartner == null
                || deliveryPartner.getId() == null) {

            throw new OrderException(
                    "Invalid delivery partner");
        }

        if (deliveryPartner.getRole()
                != USER_ROLE.ROLE_DELIVERY_PARTNER) {

            throw new OrderException(
                    "Only delivery partners can accept orders");
        }

        // Lock order row to prevent simultaneous assignment
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() ->
                        new OrderException("Order not found"));

        if (!"READY_FOR_PICKUP".equalsIgnoreCase(
                order.getOrderStatus())) {

            throw new OrderException(
                    "Order is not ready for pickup or already assigned");
        }

        if (assignmentRepository.existsByOrder_Id(orderId)) {

            throw new OrderException(
                    "This order is already assigned");
        }

        DeliveryAssignment assignment =
                new DeliveryAssignment();

        assignment.setOrder(order);
        assignment.setDeliveryPartner(deliveryPartner);
        assignment.setStatus("ASSIGNED");
        assignment.setAssignedAt(new Date());

        DeliveryAssignment savedAssignment =
                assignmentRepository.save(assignment);

        order.setOrderStatus("ASSIGNED");

        orderRepository.save(order);

        return savedAssignment;
    }

    // ================= UPDATE DELIVERY STATUS =================

    @Override
    @Transactional
    public DeliveryAssignment updateDeliveryStatus(
            Long assignmentId,
            Long deliveryPartnerId,
            String status) throws OrderException {

        if (assignmentId == null || deliveryPartnerId == null) {

            throw new OrderException(
                    "Assignment ID and delivery partner ID are required");
        }

        if (status == null || status.isBlank()) {

            throw new OrderException(
                    "Delivery status is required");
        }

        DeliveryAssignment assignment =
                assignmentRepository.findById(assignmentId)
                        .orElseThrow(() ->
                                new OrderException(
                                        "Delivery assignment not found"));

        // Verify assignment ownership
        if (assignment.getDeliveryPartner() == null
                || !deliveryPartnerId.equals(
                        assignment.getDeliveryPartner().getId())) {

            throw new OrderException(
                    "You cannot update another partner's delivery");
        }

        String newStatus = status.trim().toUpperCase();
        String currentStatus = assignment.getStatus();

        Order order = assignment.getOrder();

        if (order == null) {
            throw new OrderException(
                    "Order not found for this assignment");
        }

        if ("PICKED_UP".equals(newStatus)) {

            if (!"ASSIGNED".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Order must be assigned before pickup");
            }

            assignment.setPickedUpAt(new Date());

        } else if ("OUT_FOR_DELIVERY".equals(newStatus)) {

            if (!"PICKED_UP".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Order must be picked up first");
            }

        } else if ("DELIVERED".equals(newStatus)) {

            if (!"OUT_FOR_DELIVERY".equalsIgnoreCase(
                    currentStatus)) {

                throw new OrderException(
                        "Order must be out for delivery first");
            }

            assignment.setDeliveredAt(new Date());

        } else {

            throw new OrderException(
                    "Allowed statuses: PICKED_UP, OUT_FOR_DELIVERY, DELIVERED");
        }

        // Update assignment and order together
        assignment.setStatus(newStatus);
        order.setOrderStatus(newStatus);

        orderRepository.save(order);

        return assignmentRepository.save(assignment);
    }
}
