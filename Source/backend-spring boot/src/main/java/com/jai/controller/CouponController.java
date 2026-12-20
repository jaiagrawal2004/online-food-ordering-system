
package com.jai.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jai.model.Coupon;
import com.jai.service.CouponService;

@RestController
@RequestMapping("/api/admin/coupons")
public class CouponController {

    private final CouponService couponService;

    public CouponController(CouponService couponService) {
        this.couponService = couponService;
    }

    // CREATE COUPON
    @PostMapping
    public ResponseEntity<Coupon> createCoupon(@RequestBody Coupon coupon) {

        Coupon createdCoupon = couponService.createCoupon(coupon);

        return new ResponseEntity<>(createdCoupon, HttpStatus.CREATED);
    }

    // GET ALL COUPONS
    @GetMapping
    public ResponseEntity<List<Coupon>> getAllCoupons() {

        return ResponseEntity.ok(couponService.getAllCoupons());
    }

    // GET COUPON BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Coupon> getCouponById(@PathVariable Long id) {

        return ResponseEntity.ok(couponService.getCouponById(id));
    }

    // UPDATE COUPON
    @PutMapping("/{id}")
    public ResponseEntity<Coupon> updateCoupon(
            @PathVariable Long id,
            @RequestBody Coupon coupon) {

        return ResponseEntity.ok(couponService.updateCoupon(id, coupon));
    }

    // DELETE COUPON
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCoupon(@PathVariable Long id) {

        couponService.deleteCoupon(id);

        return ResponseEntity.ok("Coupon deleted successfully");
    }

    // GET COUPON BY CODE
    @GetMapping("/code/{code}")
    public ResponseEntity<Coupon> getCouponByCode(@PathVariable String code) {

        return ResponseEntity.ok(couponService.getCouponByCode(code));
    }
}
