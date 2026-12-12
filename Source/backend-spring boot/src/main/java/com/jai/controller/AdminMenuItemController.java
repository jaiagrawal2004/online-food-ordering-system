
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.FoodException;
import com.jai.Exception.RestaurantException;
import com.jai.Exception.UserException;
import com.jai.model.Category;
import com.jai.model.Food;
import com.jai.model.Restaurant;
import com.jai.service.CategoryService;
import com.jai.service.FoodService;
import com.jai.service.RestaurantService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/admin/food")
public class AdminMenuItemController {

    private final FoodService foodService;
    private final UserService userService;
    private final RestaurantService restaurantService;
    private final CategoryService categoryService;

    public AdminMenuItemController(
            FoodService foodService,
            UserService userService,
            RestaurantService restaurantService,
            CategoryService categoryService
    ) {

        this.foodService = foodService;
        this.userService = userService;
        this.restaurantService = restaurantService;
        this.categoryService = categoryService;
    }

    // ==========================================
    // GET ALL FOODS
    // GET /api/admin/food
    // ==========================================

    @GetMapping
    public ResponseEntity<List<Food>> getAllFoods(
            @RequestHeader("Authorization") String jwt
    ) throws UserException {

        userService.findUserProfileByJwt(jwt);

        List<Food> foods = foodService.getAllFoods();

        return ResponseEntity.ok(foods);
    }

    // ==========================================
    // ADD FOOD
    // POST /api/admin/food
    // ==========================================

    @PostMapping
    public ResponseEntity<Food> createItem(
            @RequestBody com.jai.request.CreateFoodRequest item,
            @RequestHeader("Authorization") String jwt
    ) throws FoodException, UserException, RestaurantException {

        userService.findUserProfileByJwt(jwt);

        if (item.getCategoryId() == null
                || item.getRestaurantId() == null) {

            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category ID and Restaurant ID are required"
            );
        }

        Category category =
                categoryService.findCategoryById(item.getCategoryId());

        Restaurant restaurant =
                restaurantService.findRestaurantById(item.getRestaurantId());

        Food menuItem = foodService.createFood(
                item,
                category,
                restaurant
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(menuItem);
    }

    // ==========================================
    // SEARCH FOOD
    // GET /api/admin/food/search?name=pizza
    // ==========================================

    @GetMapping("/search")
    public ResponseEntity<List<Food>> searchFood(
            @RequestParam String name,
            @RequestHeader("Authorization") String jwt
    ) throws UserException {

        userService.findUserProfileByJwt(jwt);

        List<Food> foods = foodService.searchFood(name);

        return ResponseEntity.ok(foods);
    }

    // ==========================================
    // UPDATE FOOD DETAILS
    // PUT /api/admin/food/{id}
    // ==========================================

    @PutMapping("/{id}")
    public ResponseEntity<Food> updateFood(
            @PathVariable Long id,
            @RequestBody com.jai.request.CreateFoodRequest item,
            @RequestHeader("Authorization") String jwt
    ) throws UserException, FoodException, RestaurantException {

        userService.findUserProfileByJwt(jwt);

        if (item.getCategoryId() == null
                || item.getRestaurantId() == null) {

            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category ID and Restaurant ID are required"
            );
        }

        Category category =
                categoryService.findCategoryById(item.getCategoryId());

        Restaurant restaurant =
                restaurantService.findRestaurantById(item.getRestaurantId());

        Food updatedFood = foodService.updateFood(
                id,
                item,
                category,
                restaurant
        );

        return ResponseEntity.ok(updatedFood);
    }

    // ==========================================
    // TOGGLE FOOD AVAILABILITY
    // PATCH /api/admin/food/{id}/availability
    // ==========================================

    @PatchMapping("/{id}/availability")
    public ResponseEntity<Food> updateAvailability(
            @PathVariable Long id,
            @RequestHeader("Authorization") String jwt
    ) throws UserException, FoodException {

        userService.findUserProfileByJwt(jwt);

        Food updatedFood =
                foodService.updateAvailibilityStatus(id);

        return ResponseEntity.ok(updatedFood);
    }

    // ==========================================
    // DELETE FOOD
    // DELETE /api/admin/food/{id}
    // ==========================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteItem(
            @PathVariable Long id,
            @RequestHeader("Authorization") String jwt
    ) throws UserException, FoodException {

        userService.findUserProfileByJwt(jwt);

        foodService.deleteFood(id);

        return ResponseEntity.noContent().build();
    }
}
