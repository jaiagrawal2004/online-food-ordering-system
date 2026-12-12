
package com.jai.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.jai.Exception.FoodException;
import com.jai.Exception.RestaurantException;
import com.jai.Exception.UserException;
import com.jai.model.Category;
import com.jai.model.Food;
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.repository.CategoryRepository;
import com.jai.repository.RestaurantRepository;
import com.jai.request.CreateFoodRequest;
import com.jai.service.FoodService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/owner")
public class FoodController {

    private final FoodService foodService;
    private final UserService userService;
    private final RestaurantRepository restaurantRepository;
    private final CategoryRepository categoryRepository;

    public FoodController(
            FoodService foodService,
            UserService userService,
            RestaurantRepository restaurantRepository,
            CategoryRepository categoryRepository
    ) {
        this.foodService = foodService;
        this.userService = userService;
        this.restaurantRepository = restaurantRepository;
        this.categoryRepository = categoryRepository;
    }

    private Restaurant getOwnerRestaurant(String jwt)
            throws UserException {

        User user = userService.findUserProfileByJwt(jwt);

        Restaurant restaurant =
                restaurantRepository.findByOwnerId(user.getId());

        if (restaurant == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Restaurant not found for this owner"
            );
        }

        return restaurant;
    }

    private Category getOwnerCategory(
            Long categoryId,
            Restaurant restaurant
    ) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Category not found"
                ));

        if (category.getRestaurant() == null
                || !category.getRestaurant().getId()
                        .equals(restaurant.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot use another restaurant's category"
            );
        }

        return category;
    }

    private void verifyFoodOwnership(
            Food food,
            Restaurant restaurant
    ) {
        if (food.getRestaurant() == null
                || !food.getRestaurant().getId()
                        .equals(restaurant.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot manage another restaurant's food"
            );
        }
    }

    // GET OWNER RESTAURANT FOODS
    @GetMapping("/foods")
    public ResponseEntity<List<Food>> getOwnerFoods(
            @RequestHeader("Authorization") String jwt
    ) throws UserException, FoodException {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        List<Food> foods = foodService.getRestaurantsFood(
                restaurant.getId(),
                false,
                false,
                false,
                null
        );

        return ResponseEntity.ok(foods);
    }

    // GET OWNER RESTAURANT CATEGORIES
    @GetMapping("/food-categories")
    public ResponseEntity<List<Category>> getOwnerCategories(
            @RequestHeader("Authorization") String jwt
    ) throws UserException {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        List<Category> categories =
                categoryRepository.findByRestaurantId(restaurant.getId());

        return ResponseEntity.ok(categories);
    }

    // ADD FOOD
    @PostMapping("/foods")
    public ResponseEntity<Food> createFood(
            @RequestHeader("Authorization") String jwt,
            @RequestBody CreateFoodRequest req
    ) throws UserException, FoodException, RestaurantException {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        if (req.getCategoryId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category ID is required"
            );
        }

        Category category =
                getOwnerCategory(req.getCategoryId(), restaurant);

        Food food = foodService.createFood(
                req,
                category,
                restaurant
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(food);
    }

    // EDIT FOOD
    @PutMapping("/foods/{foodId}")
    public ResponseEntity<Food> updateFood(
            @RequestHeader("Authorization") String jwt,
            @PathVariable Long foodId,
            @RequestBody CreateFoodRequest req
    ) throws UserException, FoodException {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        Food existingFood = foodService.findFoodById(foodId);
        verifyFoodOwnership(existingFood, restaurant);

        if (req.getCategoryId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category ID is required"
            );
        }

        Category category =
                getOwnerCategory(req.getCategoryId(), restaurant);

        Food updatedFood = foodService.updateFood(
                foodId,
                req,
                category,
                restaurant
        );

        return ResponseEntity.ok(updatedFood);
    }

    // DELETE FOOD
    @DeleteMapping("/foods/{foodId}")
    public ResponseEntity<Void> deleteFood(
            @RequestHeader("Authorization") String jwt,
            @PathVariable Long foodId
    ) throws UserException, FoodException {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        Food food = foodService.findFoodById(foodId);
        verifyFoodOwnership(food, restaurant);

        foodService.deleteFood(foodId);

        return ResponseEntity.noContent().build();
    }

    // TOGGLE FOOD AVAILABILITY
    @PatchMapping("/foods/{foodId}/availability")
    public ResponseEntity<Food> updateAvailability(
            @RequestHeader("Authorization") String jwt,
            @PathVariable Long foodId
    ) throws UserException, FoodException {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        Food food = foodService.findFoodById(foodId);
        verifyFoodOwnership(food, restaurant);

        Food updatedFood =
                foodService.updateAvailibilityStatus(foodId);

        return ResponseEntity.ok(updatedFood);
    }
}
