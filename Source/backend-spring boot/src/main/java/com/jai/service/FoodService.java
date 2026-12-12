
package com.jai.service;

import java.util.List;

import com.jai.Exception.FoodException;
import com.jai.Exception.RestaurantException;
import com.jai.model.Category;
import com.jai.model.Food;
import com.jai.model.Restaurant;
import com.jai.request.CreateFoodRequest;

public interface FoodService {

    // CREATE FOOD
    Food createFood(
            CreateFoodRequest req,
            Category category,
            Restaurant restaurant
    ) throws FoodException, RestaurantException;

    // DELETE FOOD
    void deleteFood(Long foodId) throws FoodException;

    // GET RESTAURANT FOODS
    List<Food> getRestaurantsFood(
            Long restaurantId,
            boolean isVegetarian,
            boolean isNonveg,
            boolean isSeasonal,
            String foodCategory
    ) throws FoodException;

    // SEARCH FOOD
    List<Food> searchFood(String keyword);

    // FIND FOOD BY ID
    Food findFoodById(Long foodId) throws FoodException;

    // UPDATE AVAILABILITY
    Food updateAvailibilityStatus(Long foodId) throws FoodException;

    // UPDATE FOOD DETAILS
    Food updateFood(
            Long foodId,
            CreateFoodRequest req,
            Category category,
            Restaurant restaurant
    ) throws FoodException;

    // GET ALL FOODS - ADMIN
    List<Food> getAllFoods();
}
