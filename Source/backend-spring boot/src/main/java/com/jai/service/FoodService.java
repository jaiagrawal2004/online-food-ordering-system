
package com.jai.service;

import java.util.List;

import com.jai.Exception.FoodException;
import com.jai.Exception.RestaurantException;
import com.jai.model.Category;
import com.jai.model.Food;
import com.jai.model.Restaurant;
import com.jai.request.CreateFoodRequest;

public interface FoodService {

    Food createFood(
            CreateFoodRequest req,
            Category category,
            Restaurant restaurant
    ) throws FoodException, RestaurantException;

    void deleteFood(Long foodId) throws FoodException;

    List<Food> getRestaurantsFood(
            Long restaurantId,
            boolean isVegetarian,
            boolean isNonveg,
            boolean isSeasonal,
            String foodCategory
    ) throws FoodException;

    List<Food> searchFood(String keyword);

    Food findFoodById(Long foodId) throws FoodException;

    Food updateAvailibilityStatus(Long foodId) throws FoodException;

    Food updateFood(
            Long foodId,
            CreateFoodRequest req,
            Category category,
            Restaurant restaurant
    ) throws FoodException;
}
