
package com.jai.service;

import com.jai.Exception.OrderException;
import com.jai.Exception.UserException;
import com.jai.model.Order;
import com.jai.model.PaymentResponse;
import com.jai.model.User;
import com.jai.request.RazorpayPaymentVerificationRequest;

public interface PaymentService {

    // Create Razorpay payment order
    PaymentResponse generatePaymentLink(Order order)
            throws OrderException;

    // Create Cash on Delivery payment
    PaymentResponse createCodPayment(Order order)
            throws OrderException;

    // Verify Razorpay payment
    PaymentResponse verifyRazorpayPayment(
            RazorpayPaymentVerificationRequest request,
            User user)
            throws OrderException, UserException;

    // Admin: Mark completed COD payment as PAID
    PaymentResponse markCodPaymentAsPaid(Long paymentId)
            throws OrderException;
}
