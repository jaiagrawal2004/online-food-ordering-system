
package com.jai.request;

import com.jai.model.Address;

import lombok.Data;

@Data
public class CreateOrderRequest {

    private Long restaurantId;

    private Address deliveryAddress;

    // RAZORPAY or COD
    private String paymentMethod;
}
