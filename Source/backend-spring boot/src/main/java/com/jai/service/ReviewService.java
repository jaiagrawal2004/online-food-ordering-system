package com.jai.service;

import java.util.List;

import com.jai.Exception.ReviewException;
import com.jai.model.Review;
import com.jai.model.User;
import com.jai.request.ReviewRequest;

public interface ReviewService {
	
    public Review submitReview(ReviewRequest review,User user);
    public void deleteReview(Long reviewId) throws ReviewException;
    public double calculateAverageRating(List<Review> reviews);
}
