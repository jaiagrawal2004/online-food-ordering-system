package com.jai.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jai.model.Review;

public interface ReviewRepository extends JpaRepository<Review, Long> {

}
