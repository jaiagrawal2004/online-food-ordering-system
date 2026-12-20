package com.jai.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class PaymentResponse {

    private Long orderId;
    private Long paymentId;
    private String paymentMethod;
    private String paymentStatus;
    private String razorpayKeyId;
    private String razorpayOrderId;
    private Long amount;
    private String currency;
}