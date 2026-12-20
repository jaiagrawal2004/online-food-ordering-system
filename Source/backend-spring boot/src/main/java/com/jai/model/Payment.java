
package com.jai.model;

import java.util.Date;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Temporal;
import jakarta.persistence.TemporalType;

import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Entity
@Table(name = "payments")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@ToString
@EqualsAndHashCode
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long orderId;

    // RAZORPAY or COD
    private String paymentMethod;

    // PENDING, PAID, FAILED
    private String paymentStatus;

    // Amount stored in rupees
    private Long totalAmount;

    private String razorpayOrderId;

    private String razorpayPaymentId;

    private String razorpaySignature;

    @Temporal(TemporalType.TIMESTAMP)
    private Date createdAt;
}
