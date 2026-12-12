
package com.jai.service;

import java.util.List;

import com.jai.Exception.CartException;
import com.jai.Exception.OrderException;
import com.jai.Exception.RestaurantException;
import com.jai.Exception.UserException;
import com.jai.model.Order;
import com.jai.model.PaymentResponse;
import com.jai.model.User;
import com.jai.request.CreateOrderRequest;

public interface OrderService {

    // Create order using RAZORPAY or COD
    PaymentResponse createOrder(CreateOrderRequest order, User user)
            throws UserException,
                   RestaurantException,
                   CartException,
                   OrderException;

    // Update order status
    Order updateOrder(Long orderId, String orderStatus)
            throws OrderException;

    // Cancel customer's own order
    void cancelOrder(Long orderId, Long customerId)
            throws OrderException;

    // Get all orders of a customer
    List<Order> getUserOrders(Long userId)
            throws OrderException;

    // Get restaurant orders with optional status filter
    List<Order> getOrdersOfRestaurant(
            Long restaurantId,
            String orderStatus)
            throws OrderException, RestaurantException;
}
