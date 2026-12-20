
package com.jai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jai.model.Review;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    // OWNER: Get restaurant reviews
    List<Review> findByRestaurant_IdOrderByCreatedAtDesc(Long restaurantId);

    // ADMIN: Get all reviews
    List<Review> findAllByOrderByCreatedAtDesc();
}
