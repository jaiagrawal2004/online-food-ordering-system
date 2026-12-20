
package com.jai.service;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;

import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.jai.Exception.OrderException;
import com.jai.Exception.UserException;
import com.jai.model.Order;
import com.jai.model.OrderItem;
import com.jai.model.Payment;
import com.jai.model.PaymentResponse;
import com.jai.model.User;
import com.jai.repository.OrderRepository;
import com.jai.repository.PaymentRepository;
import com.jai.request.RazorpayPaymentVerificationRequest;
import com.razorpay.RazorpayClient;
import com.razorpay.Utils;

@Service
public class PaymentServiceImplementation implements PaymentService {

    @Value("${razorpay.key.id}")
    private String razorpayKeyId;

    @Value("${razorpay.key.secret}")
    private String razorpayKeySecret;

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final CartService cartService;

    public PaymentServiceImplementation(
            PaymentRepository paymentRepository,
            OrderRepository orderRepository,
            CartService cartService) {

        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.cartService = cartService;
    }

    // CREATE RAZORPAY ORDER
    @Override
    public PaymentResponse generatePaymentLink(Order order)
            throws OrderException {

        validateOrderAmount(order);

        try {
            Payment payment = paymentRepository
                    .findByOrderId(order.getId())
                    .orElse(null);

            if (payment != null
                    && "PAID".equalsIgnoreCase(payment.getPaymentStatus())) {
                throw new OrderException("This order is already paid");
            }

            if (payment != null
                    && "COD".equalsIgnoreCase(payment.getPaymentMethod())) {
                throw new OrderException(
                        "This order is already registered for COD");
            }

            long amountInPaise =
                    Math.multiplyExact(order.getTotalAmount(), 100L);

            // Reuse existing pending Razorpay order
            if (payment != null
                    && "RAZORPAY".equalsIgnoreCase(payment.getPaymentMethod())
                    && "PENDING".equalsIgnoreCase(payment.getPaymentStatus())
                    && payment.getRazorpayOrderId() != null
                    && payment.getTotalAmount() != null
                    && payment.getTotalAmount().equals(order.getTotalAmount())) {

                return buildResponse(order, payment);
            }

            RazorpayClient razorpayClient =
                    new RazorpayClient(razorpayKeyId, razorpayKeySecret);

            JSONObject options = new JSONObject();
            options.put("amount", amountInPaise);
            options.put("currency", "INR");
            options.put("receipt", "order_" + order.getId());

            com.razorpay.Order razorpayOrder =
                    razorpayClient.orders.create(options);

            String razorpayOrderId = razorpayOrder.get("id");

            if (razorpayOrderId == null || razorpayOrderId.isBlank()) {
                throw new OrderException(
                        "Razorpay did not return a valid order ID");
            }

            if (payment == null) {
                payment = new Payment();
            }

            payment.setOrderId(order.getId());
            payment.setPaymentMethod("RAZORPAY");
            payment.setPaymentStatus("PENDING");
            payment.setTotalAmount(order.getTotalAmount());
            payment.setRazorpayOrderId(razorpayOrderId);
            payment.setRazorpayPaymentId(null);
            payment.setRazorpaySignature(null);
            payment.setCreatedAt(new Date());

            Payment savedPayment = paymentRepository.save(payment);

            return buildResponse(order, savedPayment);

        } catch (OrderException e) {
            throw e;
        } catch (Exception e) {
            throw new OrderException(
                    "Unable to create Razorpay order. Please try again.");
        }
    }

    // CREATE COD PAYMENT
    @Override
    public PaymentResponse createCodPayment(Order order)
            throws OrderException {

        validateOrderAmount(order);

        Payment payment = paymentRepository
                .findByOrderId(order.getId())
                .orElse(null);

        if (payment != null
                && "PAID".equalsIgnoreCase(payment.getPaymentStatus())) {
            throw new OrderException("This order is already paid");
        }

        if (payment != null
                && "RAZORPAY".equalsIgnoreCase(payment.getPaymentMethod())) {
            throw new OrderException(
                    "This order is already registered for Razorpay");
        }

        if (payment == null) {
            payment = new Payment();
        }

        payment.setOrderId(order.getId());
        payment.setPaymentMethod("COD");
        payment.setPaymentStatus("PENDING");
        payment.setTotalAmount(order.getTotalAmount());

        payment.setRazorpayOrderId(null);
        payment.setRazorpayPaymentId(null);
        payment.setRazorpaySignature(null);

        if (payment.getCreatedAt() == null) {
            payment.setCreatedAt(new Date());
        }

        Payment savedPayment = paymentRepository.save(payment);

        return buildResponse(order, savedPayment);
    }

    // VERIFY RAZORPAY PAYMENT
    @Override
    @Transactional(rollbackFor = Exception.class)
    public PaymentResponse verifyRazorpayPayment(
            RazorpayPaymentVerificationRequest request,
            User user) throws OrderException, UserException {

        if (request == null
                || request.getOrderId() == null
                || isBlank(request.getRazorpayOrderId())
                || isBlank(request.getRazorpayPaymentId())
                || isBlank(request.getRazorpaySignature())) {

            throw new OrderException(
                    "All Razorpay payment verification details are required");
        }

        if (user == null || user.getId() == null) {
            throw new OrderException("Invalid customer");
        }

        // Lock order first
        Order order = orderRepository
                .findByIdForUpdate(request.getOrderId())
                .orElseThrow(() ->
                        new OrderException("Order not found"));

        // Verify order ownership
        if (order.getCustomer() == null
                || !user.getId().equals(order.getCustomer().getId())) {

            throw new OrderException(
                    "You are not authorized to verify this order");
        }

        // Lock payment row
        Payment payment = paymentRepository
                .findByOrderIdForUpdate(order.getId())
                .orElseThrow(() ->
                        new OrderException("Payment record not found"));

        // Validate payment method and Razorpay order ID
        if (!"RAZORPAY".equalsIgnoreCase(payment.getPaymentMethod())
                || !request.getRazorpayOrderId()
                        .equals(payment.getRazorpayOrderId())) {

            throw new OrderException("Invalid Razorpay order");
        }

        // Already paid: verify the same payment ID is being retried
        if ("PAID".equalsIgnoreCase(payment.getPaymentStatus())) {

            if (payment.getRazorpayPaymentId() == null
                    || !payment.getRazorpayPaymentId()
                            .equals(request.getRazorpayPaymentId())) {

                throw new OrderException(
                        "Payment has already been completed with another payment ID");
            }

            return buildResponse(order, payment);
        }

        if (!"PENDING".equalsIgnoreCase(payment.getPaymentStatus())) {
            throw new OrderException(
                    "Payment is not in a valid pending state");
        }

        validateOrderAmount(order);

        if (payment.getTotalAmount() == null
                || !payment.getTotalAmount().equals(order.getTotalAmount())) {

            throw new OrderException(
                    "Payment amount does not match order amount");
        }

        try {
            // Verify Razorpay signature
            String payload = request.getRazorpayOrderId()
                    + "|" + request.getRazorpayPaymentId();

            boolean signatureValid = Utils.verifySignature(
                    payload,
                    request.getRazorpaySignature(),
                    razorpayKeySecret);

            if (!signatureValid) {
                throw new OrderException("Invalid Razorpay signature");
            }

            // Verify payment directly with Razorpay
            RazorpayClient razorpayClient =
                    new RazorpayClient(razorpayKeyId, razorpayKeySecret);

            com.razorpay.Payment razorpayPayment =
                    razorpayClient.payments.fetch(
                            request.getRazorpayPaymentId());

            String fetchedOrderId = razorpayPayment.get("order_id");
            String fetchedStatus = razorpayPayment.get("status");
            String currency = razorpayPayment.get("currency");

            Object amountObject = razorpayPayment.get("amount");

            if (!(amountObject instanceof Number)) {
                throw new OrderException(
                        "Invalid payment amount received from Razorpay");
            }

            long fetchedAmount =
                    ((Number) amountObject).longValue();

            long expectedAmount =
                    Math.multiplyExact(order.getTotalAmount(), 100L);

            if (!request.getRazorpayOrderId().equals(fetchedOrderId)
                    || fetchedAmount != expectedAmount
                    || !"INR".equalsIgnoreCase(currency)
                    || !"captured".equalsIgnoreCase(fetchedStatus)) {

                throw new OrderException(
                        "Payment is not captured or payment details do not match");
            }

            // Save verified payment
            payment.setRazorpayPaymentId(
                    request.getRazorpayPaymentId());

            payment.setRazorpaySignature(
                    request.getRazorpaySignature());

            payment.setPaymentStatus("PAID");

            Payment savedPayment =
                    paymentRepository.save(payment);

            // Update order
            order.setPayment(savedPayment);
            order.setOrderStatus("PLACED");

            Order savedOrder = orderRepository.save(order);

            // Collect original checkout cart item IDs
            List<Long> checkoutCartItemIds = new ArrayList<>();

            if (savedOrder.getItems() != null) {
                for (OrderItem item : savedOrder.getItems()) {
                    if (item.getCartItemId() != null) {
                        checkoutCartItemIds.add(item.getCartItemId());
                    }
                }
            }

            // Run cart cleanup only after payment transaction commits
            if (!checkoutCartItemIds.isEmpty()) {

                List<Long> itemIdsToRemove =
                        new ArrayList<>(checkoutCartItemIds);

                Long customerId = user.getId();

                TransactionSynchronizationManager
                        .registerSynchronization(
                                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {
                        try {
                            cartService.removeCheckoutItems(
                                    customerId,
                                    itemIdsToRemove);
                        } catch (Exception e) {
                            // Payment remains PAID.
                            System.err.println(
                                    "Cart cleanup failed after payment commit. "
                                    + "Order ID: " + savedOrder.getId());
                        }
                    }
                });
            }

            return buildResponse(savedOrder, savedPayment);

        } catch (OrderException e) {
            throw e;
        } catch (Exception e) {
            throw new OrderException(
                    "Payment verification failed. Please contact support if money was deducted.");
        }
    }

    // ADMIN: MARK COD PAYMENT AS PAID
    @Override
    @Transactional(rollbackFor = Exception.class)
    public PaymentResponse markCodPaymentAsPaid(Long paymentId)
            throws OrderException {

        if (paymentId == null) {
            throw new OrderException("Invalid payment ID");
        }

        // Find payment to identify the order
        Payment existingPayment = paymentRepository.findById(paymentId)
                .orElseThrow(() ->
                        new OrderException("Payment not found"));

        if (existingPayment.getOrderId() == null) {
            throw new OrderException("Payment order ID is missing");
        }

        // Lock order first
        Order order = orderRepository
                .findByIdForUpdate(existingPayment.getOrderId())
                .orElseThrow(() ->
                        new OrderException("Order not found"));

        // Lock payment row
        Payment payment = paymentRepository
                .findByOrderIdForUpdate(order.getId())
                .orElseThrow(() ->
                        new OrderException("Payment record not found"));

        if (!paymentId.equals(payment.getId())) {
            throw new OrderException("Invalid payment record");
        }

        // Only COD payments
        if (!"COD".equalsIgnoreCase(payment.getPaymentMethod())) {
            throw new OrderException(
                    "Only COD payments can be marked as paid");
        }

        // Order must be completed
        if (!"COMPLETED".equalsIgnoreCase(order.getOrderStatus())) {
            throw new OrderException(
                    "Order must be COMPLETED before marking COD as PAID");
        }

        // Already paid: return current status
        if ("PAID".equalsIgnoreCase(payment.getPaymentStatus())) {
            return buildResponse(order, payment);
        }

        if (!"PENDING".equalsIgnoreCase(payment.getPaymentStatus())) {
            throw new OrderException(
                    "Only pending COD payments can be marked as paid");
        }

        // Validate amount
        validateOrderAmount(order);

        if (payment.getTotalAmount() == null
                || !payment.getTotalAmount().equals(order.getTotalAmount())) {

            throw new OrderException(
                    "Payment amount does not match order amount");
        }

        payment.setPaymentStatus("PAID");

        Payment savedPayment = paymentRepository.save(payment);

        // Synchronize order payment reference
        order.setPayment(savedPayment);
        orderRepository.save(order);

        return buildResponse(order, savedPayment);
    }

    // VALIDATE ORDER AMOUNT
    private void validateOrderAmount(Order order)
            throws OrderException {

        if (order == null || order.getId() == null) {
            throw new OrderException("Invalid order");
        }

        if (order.getTotalAmount() == null
                || order.getTotalAmount() <= 0) {

            throw new OrderException("Invalid order amount");
        }

        try {
            Math.multiplyExact(order.getTotalAmount(), 100L);
        } catch (ArithmeticException e) {
            throw new OrderException("Order amount is too large");
        }
    }

    // CHECK EMPTY STRING
    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    // BUILD PAYMENT RESPONSE
    private PaymentResponse buildResponse(
            Order order,
            Payment payment) throws OrderException {

        PaymentResponse response = new PaymentResponse();

        response.setOrderId(order.getId());
        response.setPaymentId(payment.getId());
        response.setPaymentMethod(payment.getPaymentMethod());
        response.setPaymentStatus(payment.getPaymentStatus());
        response.setCurrency("INR");

        if (payment.getTotalAmount() == null) {
            throw new OrderException("Payment amount is missing");
        }

        try {
            response.setAmount(
                    Math.multiplyExact(payment.getTotalAmount(), 100L));
        } catch (ArithmeticException e) {
            throw new OrderException("Payment amount is too large");
        }

        if ("RAZORPAY".equalsIgnoreCase(payment.getPaymentMethod())) {
            response.setRazorpayKeyId(razorpayKeyId);
            response.setRazorpayOrderId(payment.getRazorpayOrderId());
        }

        return response;
    }
}
