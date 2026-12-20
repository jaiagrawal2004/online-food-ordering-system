
package com.jai.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.jai.model.Coupon;
import com.jai.repository.CouponRepository;

@Service
public class CouponServiceImplementation implements CouponService {

    private final CouponRepository couponRepository;

    public CouponServiceImplementation(CouponRepository couponRepository) {
        this.couponRepository = couponRepository;
    }

    @Override
    public Coupon createCoupon(Coupon coupon) {

        if (couponRepository.existsByCode(coupon.getCode())) {
            throw new RuntimeException("Coupon code already exists");
        }

        return couponRepository.save(coupon);
    }

    @Override
    public List<Coupon> getAllCoupons() {
        return couponRepository.findAll();
    }

    @Override
    public Coupon getCouponById(Long id) {
        return couponRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Coupon not found"));
    }

    @Override
    public Coupon updateCoupon(Long id, Coupon coupon) {

        Coupon existingCoupon = getCouponById(id);

        existingCoupon.setCode(coupon.getCode());
        existingCoupon.setDiscountAmount(coupon.getDiscountAmount());
        existingCoupon.setValidityPeriod(coupon.getValidityPeriod());
        existingCoupon.setTermsAndConditions(coupon.getTermsAndConditions());

        return couponRepository.save(existingCoupon);
    }

    @Override
    public void deleteCoupon(Long id) {

        Coupon coupon = getCouponById(id);
        couponRepository.delete(coupon);
    }

    @Override
    public Coupon getCouponByCode(String code) {

        return couponRepository.findByCode(code)
                .orElseThrow(() -> new RuntimeException("Coupon not found"));
    }
}
