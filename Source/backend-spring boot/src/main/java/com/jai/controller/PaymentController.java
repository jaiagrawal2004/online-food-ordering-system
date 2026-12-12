
package com.jai.controller;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.OrderException;
import com.jai.model.Payment;
import com.jai.model.PaymentResponse;
import com.jai.repository.PaymentRepository;
import com.jai.service.PaymentService;

@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymentRepository paymentRepository;

    public PaymentController(
            PaymentService paymentService,
            PaymentRepository paymentRepository) {

        this.paymentService = paymentService;
        this.paymentRepository = paymentRepository;
    }

    // Admin: Get all payments
    @GetMapping("/admin/payments")
    public ResponseEntity<List<Payment>> getAllPayments() {

        List<Payment> payments = paymentRepository.findAll(
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        return ResponseEntity.ok(payments);
    }

    // Admin: Mark COD payment as PAID
    @PutMapping("/admin/payments/{paymentId}/mark-paid")
    public ResponseEntity<PaymentResponse> markCodPaymentAsPaid(
            @PathVariable Long paymentId) throws OrderException {

        PaymentResponse response =
                paymentService.markCodPaymentAsPaid(paymentId);

        return ResponseEntity.ok(response);
    }
}
