
package com.jai.service;

import java.util.List;

import com.jai.Exception.OrderException;
import com.jai.model.DeliveryAssignment;
import com.jai.model.Order;
import com.jai.model.User;

public interface DeliveryService {

    // Get orders available for delivery
    List<Order> getAvailableOrders();

    // Get logged-in delivery partner's assignments
    List<DeliveryAssignment> getMyAssignments(Long deliveryPartnerId);

    // Accept and assign an order
    DeliveryAssignment acceptOrder(Long orderId, User deliveryPartner)
            throws OrderException;

    // Update delivery status
    DeliveryAssignment updateDeliveryStatus(
            Long assignmentId,
            Long deliveryPartnerId,
            String status
    ) throws OrderException;
}
