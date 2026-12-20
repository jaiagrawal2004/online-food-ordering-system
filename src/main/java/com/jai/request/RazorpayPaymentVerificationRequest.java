
package com.jai.request;

import lombok.Data;

@Data
public class RazorpayPaymentVerificationRequest {

    private Long orderId;

    private String razorpayOrderId;

    private String razorpayPaymentId;

    private String razorpaySignature;
}
