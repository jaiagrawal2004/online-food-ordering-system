
package com.jai.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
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
import com.jai.request.CreateFoodRequest;
import com.jai.service.CategoryService;
import com.jai.service.FoodService;
import com.jai.service.RestaurantService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/owner/food")
public class OwnerFoodController {

    private final FoodService foodService;
    private final UserService userService;
    private final RestaurantService restaurantService;
    private final CategoryService categoryService;

    public OwnerFoodController(
            FoodService foodService,
            UserService userService,
            RestaurantService restaurantService,
            CategoryService categoryService) {

        this.foodService = foodService;
        this.userService = userService;
        this.restaurantService = restaurantService;
        this.categoryService = categoryService;
    }

    @PostMapping
    public ResponseEntity<Food> createFood(
            @RequestHeader("Authorization") String jwt,
            @RequestBody CreateFoodRequest request)
            throws UserException, RestaurantException, FoodException {

        // 1. Validate owner
        User user = userService.findUserProfileByJwt(jwt);

        if (user == null
                || user.getRole() == null
                || !"ROLE_RESTAURANT_OWNER".equals(
                        user.getRole().toString())) {

            throw new UserException(
                    "Access denied: Restaurant owner only");
        }

        // 2. Validate request
        if (request == null || request.getCategoryId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category ID is required");
        }

        if (request.getName() == null
                || request.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Food name is required");
        }

        if (request.getPrice() == null || request.getPrice() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Valid food price is required");
        }

        // 3. Get logged-in owner's restaurant
        Restaurant restaurant =
                restaurantService.getRestaurantsByUserId(user.getId());

        // 4. Fetch selected category
        Category category =
                categoryService.findCategoryById(request.getCategoryId());

        // 5. Ensure category belongs to this restaurant
        if (category.getRestaurant() == null
                || category.getRestaurant().getId() == null
                || !category.getRestaurant().getId()
                        .equals(restaurant.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Selected category does not belong to your restaurant");
        }

        // 6. Create food in owner's restaurant
        Food food = foodService.createFood(
                request,
                category,
                restaurant
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(food);
    }
}
