
package com.jai.service;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jai.Exception.FoodException;
import com.jai.Exception.RestaurantException;
import com.jai.model.Category;
import com.jai.model.Food;
import com.jai.model.Restaurant;
import com.jai.repository.foodRepository;
import com.jai.request.CreateFoodRequest;

@Service
public class FoodServiceImplementation implements FoodService {

    private final foodRepository foodRepository;

    public FoodServiceImplementation(foodRepository foodRepository) {
        this.foodRepository = foodRepository;
    }

    @Override
    @Transactional
    public Food createFood(
            CreateFoodRequest req,
            Category category,
            Restaurant restaurant
    ) throws FoodException, RestaurantException {

        Food food = new Food();

        food.setFoodCategory(category);
        food.setCreationDate(new Date());
        food.setDescription(req.getDescription());
        food.setImages(
                req.getImages() != null ? req.getImages() : new ArrayList<>()
        );
        food.setName(req.getName());
        food.setPrice(req.getPrice());
        food.setSeasonal(req.isSeasonal());
        food.setVegetarian(req.isVegetarian());
        food.setIngredients(
                req.getIngredients() != null
                        ? req.getIngredients()
                        : new ArrayList<>()
        );
        food.setRestaurant(restaurant);

        // Newly created food is available by default.
        food.setAvailable(true);

        Food savedFood = foodRepository.save(food);

        if (restaurant.getFoods() == null) {
            restaurant.setFoods(new ArrayList<>());
        }

        restaurant.getFoods().add(savedFood);

        return savedFood;
    }

    @Override
    @Transactional
    public void deleteFood(Long foodId) throws FoodException {

        Food food = findFoodById(foodId);

        Restaurant restaurant = food.getRestaurant();

        if (restaurant != null && restaurant.getFoods() != null) {
            restaurant.getFoods().removeIf(
                    item -> item.getId().equals(foodId)
            );
        }

        food.setRestaurant(null);
        foodRepository.delete(food);
    }

    @Override
    public List<Food> getRestaurantsFood(
            Long restaurantId,
            boolean isVegetarian,
            boolean isNonveg,
            boolean isSeasonal,
            String foodCategory
    ) throws FoodException {

        List<Food> foods =
                foodRepository.findByRestaurantId(restaurantId);

        if (isVegetarian) {
            foods = filterByVegetarian(foods);
        }

        if (isNonveg) {
            foods = filterByNonveg(foods);
        }

        if (isSeasonal) {
            foods = filterBySeasonal(foods);
        }

        if (foodCategory != null && !foodCategory.isBlank()) {
            foods = filterByFoodCategory(foods, foodCategory);
        }

        return foods;
    }

    private List<Food> filterByVegetarian(List<Food> foods) {
        return foods.stream()
                .filter(Food::isVegetarian)
                .collect(Collectors.toList());
    }

    private List<Food> filterByNonveg(List<Food> foods) {
        return foods.stream()
                .filter(food -> !food.isVegetarian())
                .collect(Collectors.toList());
    }

    private List<Food> filterBySeasonal(List<Food> foods) {
        return foods.stream()
                .filter(Food::isSeasonal)
                .collect(Collectors.toList());
    }

    private List<Food> filterByFoodCategory(
            List<Food> foods,
            String foodCategory
    ) {
        return foods.stream()
                .filter(food ->
                        food.getFoodCategory() != null
                        && food.getFoodCategory().getName() != null
                        && food.getFoodCategory().getName()
                                .equalsIgnoreCase(foodCategory.trim())
                )
                .collect(Collectors.toList());
    }

    @Override
    public List<Food> searchFood(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return new ArrayList<>();
        }

        return foodRepository.searchByNameOrCategory(keyword.trim());
    }

    @Override
    @Transactional
    public Food updateAvailibilityStatus(Long id) throws FoodException {

        Food food = findFoodById(id);
        food.setAvailable(!food.isAvailable());

        return foodRepository.save(food);
    }

    @Override
    @Transactional
    public Food updateFood(
            Long foodId,
            CreateFoodRequest req,
            Category category,
            Restaurant restaurant
    ) throws FoodException {

        Food food = findFoodById(foodId);

        food.setName(req.getName());
        food.setDescription(req.getDescription());
        food.setPrice(req.getPrice());
        food.setFoodCategory(category);
        food.setRestaurant(restaurant);
        food.setVegetarian(req.isVegetarian());
        food.setSeasonal(req.isSeasonal());

        if (req.getImages() != null) {
            food.setImages(req.getImages());
        }

        if (req.getIngredients() != null) {
            food.setIngredients(req.getIngredients());
        }

        return foodRepository.save(food);
    }

    @Override
    public Food findFoodById(Long foodId) throws FoodException {

        Optional<Food> food = foodRepository.findById(foodId);

        if (food.isPresent()) {
            return food.get();
        }

        throw new FoodException(
                "Food with id " + foodId + " not found"
        );
    }
}
