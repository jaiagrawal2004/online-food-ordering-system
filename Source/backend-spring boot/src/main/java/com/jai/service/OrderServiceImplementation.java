
package com.jai.service;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jai.Exception.CartException;
import com.jai.Exception.OrderException;
import com.jai.Exception.RestaurantException;
import com.jai.Exception.UserException;
import com.jai.model.Address;
import com.jai.model.Cart;
import com.jai.model.CartItem;
import com.jai.model.Order;
import com.jai.model.OrderItem;
import com.jai.model.Payment;
import com.jai.model.PaymentResponse;
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.repository.AddressRepository;
import com.jai.repository.OrderItemRepository;
import com.jai.repository.OrderRepository;
import com.jai.repository.PaymentRepository;
import com.jai.repository.RestaurantRepository;
import com.jai.repository.UserRepository;
import com.jai.request.CreateOrderRequest;

@Service
public class OrderServiceImplementation implements OrderService {

    @Autowired
    private AddressRepository addressRepository;

    @Autowired
    private CartService cartService;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private RestaurantRepository restaurantRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private NotificationService notificationService;


    // ==========================================
    // CREATE ORDER
    // ==========================================

    @Override
    @Transactional(rollbackFor = Exception.class)
    public PaymentResponse createOrder(
            CreateOrderRequest request,
            User user)
            throws UserException, RestaurantException,
            CartException, OrderException {

        if (user == null || user.getId() == null) {
            throw new OrderException("Invalid customer");
        }

        if (request == null
                || request.getRestaurantId() == null
                || request.getDeliveryAddress() == null
                || request.getPaymentMethod() == null
                || request.getPaymentMethod().isBlank()) {

            throw new OrderException(
                    "Restaurant, delivery address and payment method are required");
        }

        String paymentMethod =
                request.getPaymentMethod().trim().toUpperCase();

        if (!paymentMethod.equals("RAZORPAY")
                && !paymentMethod.equals("COD")) {

            throw new OrderException(
                    "Payment method must be RAZORPAY or COD");
        }

        // Find restaurant
        Restaurant restaurant = restaurantRepository
                .findById(request.getRestaurantId())
                .orElseThrow(() ->
                        new RestaurantException("Restaurant not found"));

        // Find customer cart
        Cart cart = cartService.findCartByUserId(user.getId());

        if (cart == null
                || cart.getItems() == null
                || cart.getItems().isEmpty()) {

            throw new OrderException("Your cart is empty");
        }

        // Checkout snapshot
        List<CartItem> checkoutItems =
                new ArrayList<>(cart.getItems());

        List<Long> checkoutCartItemIds = new ArrayList<>();

        int totalItems = 0;

        // Validate cart items
        for (CartItem cartItem : checkoutItems) {

            if (cartItem == null
                    || cartItem.getId() == null
                    || cartItem.getFood() == null
                    || cartItem.getFood().getRestaurant() == null
                    || cartItem.getFood().getRestaurant().getId() == null
                    || !cartItem.getFood().getRestaurant().getId()
                            .equals(restaurant.getId())) {

                throw new OrderException(
                        "Your cart contains invalid food or food from another restaurant");
            }

            if (cartItem.getQuantity() <= 0) {
                throw new OrderException("Invalid cart item quantity");
            }

            checkoutCartItemIds.add(cartItem.getId());

            totalItems = Math.addExact(
                    totalItems, cartItem.getQuantity());
        }

        // Calculate amount on backend
        Long totalPrice = cartService.calculateCartTotals(cart);

        if (totalPrice == null || totalPrice <= 0) {
            throw new OrderException("Invalid order amount");
        }

        // Save delivery address
        Address savedAddress =
                addressRepository.save(request.getDeliveryAddress());

        if (user.getAddresses() == null) {
            user.setAddresses(new ArrayList<>());
        }

        user.getAddresses().add(savedAddress);
        userRepository.save(user);

        // Create order
        Order createdOrder = new Order();

        createdOrder.setCustomer(user);
        createdOrder.setRestaurant(restaurant);
        createdOrder.setDeliveryAddress(savedAddress);
        createdOrder.setCreatedAt(new Date());
        createdOrder.setTotalAmount(totalPrice);

        createdOrder.setOrderStatus(
                paymentMethod.equals("COD")
                        ? "PLACED"
                        : "PENDING");

        createdOrder.setTotalItem(totalItems);
        createdOrder.setTotalPrice(Math.toIntExact(totalPrice));

        // Create order items
        List<OrderItem> orderItems = new ArrayList<>();

        for (CartItem cartItem : checkoutItems) {

            OrderItem orderItem = new OrderItem();

            orderItem.setFood(cartItem.getFood());
            orderItem.setQuantity(cartItem.getQuantity());

            orderItem.setIngredients(
                    cartItem.getIngredients() == null
                            ? new ArrayList<>()
                            : new ArrayList<>(cartItem.getIngredients()));

            orderItem.setCartItemId(cartItem.getId());

            long itemTotal = Math.multiplyExact(
                    cartItem.getFood().getPrice(),
                    (long) cartItem.getQuantity());

            orderItem.setTotalPrice(itemTotal);

            OrderItem savedOrderItem =
                    orderItemRepository.save(orderItem);

            orderItems.add(savedOrderItem);
        }

        createdOrder.setItems(orderItems);

        // Save order
        Order savedOrder = orderRepository.save(createdOrder);

        // Update restaurant orders collection
        if (restaurant.getOrders() == null) {
            restaurant.setOrders(new ArrayList<>());
        }

        restaurant.getOrders().add(savedOrder);

        // Create payment
        PaymentResponse response;

        if (paymentMethod.equals("RAZORPAY")) {
            response = paymentService.generatePaymentLink(savedOrder);
        } else {
            response = paymentService.createCodPayment(savedOrder);
        }

        // Attach payment to order
        Payment savedPayment = paymentRepository
                .findByOrderId(savedOrder.getId())
                .orElseThrow(() ->
                        new OrderException(
                                "Payment record could not be created"));

        savedOrder.setPayment(savedPayment);
        orderRepository.save(savedOrder);

        // COD: remove only checkout items
        if (paymentMethod.equals("COD")) {
            cartService.removeCheckoutItems(
                    user.getId(), checkoutCartItemIds);
        }

        // Razorpay cart items are removed after successful verification
        return response;
    }


    // ==========================================
    // CANCEL CUSTOMER ORDER
    // ==========================================

    @Override
    @Transactional
    public void cancelOrder(Long orderId, Long customerId)
            throws OrderException {

        if (orderId == null || customerId == null) {
            throw new OrderException(
                    "Order ID and customer ID are required");
        }

        // Lock order while cancellation is being processed
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() ->
                        new OrderException(
                                "Order not found with id " + orderId));

        // Verify order ownership
        if (order.getCustomer() == null
                || order.getCustomer().getId() == null
                || !customerId.equals(order.getCustomer().getId())) {

            throw new OrderException(
                    "You are not authorized to cancel this order");
        }

        String currentStatus = order.getOrderStatus();

        if ("CANCELLED".equalsIgnoreCase(currentStatus)) {
            throw new OrderException(
                    "Order is already cancelled");
        }

        // Only allow cancellation before preparation
        if (!"PLACED".equalsIgnoreCase(currentStatus)
                && !"PENDING".equalsIgnoreCase(currentStatus)
                && !"CONFIRMED".equalsIgnoreCase(currentStatus)) {

            throw new OrderException(
                    "Order cannot be cancelled at this stage");
        }

        // Paid orders require refund processing
        if (order.getPayment() != null
                && "PAID".equalsIgnoreCase(
                        order.getPayment().getPaymentStatus())) {

            throw new OrderException(
                    "This order is already paid. Refund processing is required before cancellation");
        }

        // Update status instead of deleting order
        order.setOrderStatus("CANCELLED");

        Order cancelledOrder = orderRepository.save(order);

        // Send cancellation notification
        notificationService.sendOrderStatusNotification(
                cancelledOrder);
    }


    // ==========================================
    // FIND ORDER BY ID
    // ==========================================

    public Order findOrderById(Long orderId)
            throws OrderException {

        if (orderId == null) {
            throw new OrderException("Order ID is required");
        }

        return orderRepository.findById(orderId)
                .orElseThrow(() ->
                        new OrderException(
                                "Order not found with id " + orderId));
    }


    // ==========================================
    // CUSTOMER ORDERS
    // ==========================================

    @Override
    public List<Order> getUserOrders(Long userId)
            throws OrderException {

        if (userId == null) {
            throw new OrderException("Customer ID is required");
        }

        return orderRepository.findAllUserOrders(userId);
    }


    // ==========================================
    // RESTAURANT ORDERS
    // ==========================================

    @Override
    public List<Order> getOrdersOfRestaurant(
            Long restaurantId,
            String orderStatus)
            throws OrderException, RestaurantException {

        if (restaurantId == null) {
            throw new RestaurantException(
                    "Restaurant ID is required");
        }

        List<Order> orders =
                orderRepository.findOrdersByRestaurantId(restaurantId);

        if (orderStatus != null && !orderStatus.isBlank()) {

            orders = orders.stream()
                    .filter(order ->
                            orderStatus.equalsIgnoreCase(
                                    order.getOrderStatus()))
                    .collect(Collectors.toList());
        }

        return orders;
    }


    // ==========================================
    // UPDATE ORDER STATUS
    // ==========================================

    @Override
    @Transactional
    public Order updateOrder(Long orderId, String orderStatus)
            throws OrderException {

        if (orderId == null) {
            throw new OrderException("Order ID is required");
        }

        if (orderStatus == null || orderStatus.isBlank()) {
            throw new OrderException("Order status is required");
        }

        Order order = findOrderById(orderId);

        String status = orderStatus.trim().toUpperCase();
        String currentStatus = order.getOrderStatus();

        // Cancelled order cannot be updated
        if ("CANCELLED".equalsIgnoreCase(currentStatus)) {
            throw new OrderException(
                    "Cancelled order cannot be updated");
        }

        // Restaurant/Admin managed statuses
        if (status.equals("PLACED")
                || status.equals("PENDING")
                || status.equals("CONFIRMED")
                || status.equals("REJECTED")
                || status.equals("PREPARING")
                || status.equals("READY_FOR_PICKUP")
                || status.equals("COMPLETED")) {

            // Prevent changing delivery-managed orders
            if ("ASSIGNED".equalsIgnoreCase(currentStatus)
                    || "PICKED_UP".equalsIgnoreCase(currentStatus)
                    || "OUT_FOR_DELIVERY".equalsIgnoreCase(currentStatus)
                    || "DELIVERED".equalsIgnoreCase(currentStatus)) {

                throw new OrderException(
                        "Order is already assigned to delivery. "
                        + "Delivery status must be updated by the delivery partner.");
            }

            order.setOrderStatus(status);

            Order updatedOrder = orderRepository.save(order);

            notificationService.sendOrderStatusNotification(
                    updatedOrder);

            return updatedOrder;
        }

        throw new OrderException(
                "Invalid status. Allowed statuses: "
                + "PLACED, PENDING, CONFIRMED, REJECTED, "
                + "PREPARING, READY_FOR_PICKUP, COMPLETED");
    }
}
