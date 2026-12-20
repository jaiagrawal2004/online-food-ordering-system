
package com.jai.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.jai.Exception.ReviewException;
import com.jai.Exception.UserException;
import com.jai.model.Restaurant;
import com.jai.model.Review;
import com.jai.model.User;
import com.jai.repository.RestaurantRepository;
import com.jai.repository.ReviewRepository;
import com.jai.request.ReviewRequest;

@Service
public class ReviewServiceImplementation implements ReviewService {

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private RestaurantRepository restaurantRepository;

    // CUSTOMER: SUBMIT REVIEW
    @Override
    public Review submitReview(ReviewRequest reviewRequest, User user) {

        Optional<Restaurant> restaurant =
                restaurantRepository.findById(
                        reviewRequest.getRestaurantId()
                );

        if (restaurant.isEmpty()) {
            throw new IllegalArgumentException("Restaurant not found");
        }

        Review review = new Review();

        review.setRestaurant(restaurant.get());
        review.setCustomer(user);
        review.setMessage(reviewRequest.getReviewText());
        review.setRating(reviewRequest.getRating());
        review.setCreatedAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    // DELETE REVIEW
    @Override
    public void deleteReview(Long reviewId) throws ReviewException {

        Optional<Review> optionalReview =
                reviewRepository.findById(reviewId);

        if (optionalReview.isEmpty()) {
            throw new ReviewException(
                    "Review with ID " + reviewId + " not found"
            );
        }

        reviewRepository.delete(optionalReview.get());
    }

    // CALCULATE AVERAGE RATING
    @Override
    public double calculateAverageRating(List<Review> reviews) {

        if (reviews == null || reviews.isEmpty()) {
            return 0.0;
        }

        double totalRating = 0.0;

        for (Review review : reviews) {
            totalRating += review.getRating();
        }

        return totalRating / reviews.size();
    }

    // OWNER: GET RESTAURANT REVIEWS
    @Override
    public List<Review> getRestaurantReviews(User owner)
            throws UserException {

        Restaurant restaurant =
                restaurantRepository.findByOwnerId(owner.getId());

        if (restaurant == null) {
            return List.of();
        }

        return reviewRepository
                .findByRestaurant_IdOrderByCreatedAtDesc(
                        restaurant.getId()
                );
    }

    // ADMIN: GET ALL REVIEWS
    @Override
    public List<Review> getAllReviews() {

        return reviewRepository.findAllByOrderByCreatedAtDesc();
    }
}
