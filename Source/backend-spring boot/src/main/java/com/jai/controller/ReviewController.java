
package com.jai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.ReviewException;
import com.jai.Exception.UserException;
import com.jai.model.Review;
import com.jai.model.User;
import com.jai.request.ReviewRequest;
import com.jai.service.ReviewService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api")
public class ReviewController {

    @Autowired
    private ReviewService reviewService;

    @Autowired
    private UserService userService;

    // CUSTOMER: SUBMIT REVIEW
    @PostMapping("/review")
    public ResponseEntity<Review> createReview(
            @RequestBody ReviewRequest review,
            @RequestHeader("Authorization") String jwt
    ) throws UserException {

        User user = userService.findUserProfileByJwt(jwt);

        Review submittedReview =
                reviewService.submitReview(review, user);

        return ResponseEntity.ok(submittedReview);
    }

    // OWNER: GET OWN RESTAURANT REVIEWS
    @GetMapping("/owner/reviews")
    public ResponseEntity<List<Review>> getRestaurantReviews(
            @RequestHeader("Authorization") String jwt
    ) throws UserException {

        User owner = userService.findUserProfileByJwt(jwt);

        List<Review> reviews =
                reviewService.getRestaurantReviews(owner);

        return ResponseEntity.ok(reviews);
    }

    // DELETE REVIEW
    @DeleteMapping("/delete/{reviewId}")
    public ResponseEntity<String> deleteReview(
            @PathVariable Long reviewId
    ) throws ReviewException {

        reviewService.deleteReview(reviewId);

        return new ResponseEntity<>(
                "Review deleted successfully",
                HttpStatus.OK
        );
    }

    // CALCULATE AVERAGE RATING
    @GetMapping("/average-rating")
    public ResponseEntity<Double> calculateAverageRating(
            @RequestBody List<Review> reviews
    ) {

        double averageRating =
                reviewService.calculateAverageRating(reviews);

        return ResponseEntity.ok(averageRating);
    }
}
