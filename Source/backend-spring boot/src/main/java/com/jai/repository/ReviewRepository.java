
package com.jai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jai.model.Review;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByRestaurant_IdOrderByCreatedAtDesc(Long restaurantId);

}
