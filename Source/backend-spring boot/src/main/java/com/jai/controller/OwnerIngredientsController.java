
package com.jai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.jai.model.IngredientCategory;
import com.jai.model.IngredientsItem;
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.request.CreateIngredientCategoryRequest;
import com.jai.request.CreateIngredientRequest;
import com.jai.service.IngredientsService;
import com.jai.service.RestaurantService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/owner/ingredients")
public class OwnerIngredientsController {

    @Autowired
    private UserService userService;

    @Autowired
    private RestaurantService restaurantService;

    @Autowired
    private IngredientsService ingredientsService;

    // ==========================================
    // GET OWNER RESTAURANT
    // ==========================================

    private Restaurant getOwnerRestaurant(String jwt) throws Exception {

        User user = userService.findUserProfileByJwt(jwt);

        if (user == null ||
            user.getRole() == null ||
            !user.getRole().toString().equals("ROLE_RESTAURANT_OWNER")) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Only restaurant owners can access ingredients"
            );
        }

        Restaurant restaurant =
            restaurantService.getRestaurantsByUserId(user.getId());

        if (restaurant == null) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Restaurant not found for this owner"
            );
        }

        return restaurant;
    }

    // ==========================================
    // GET ALL INGREDIENTS
    // GET /api/owner/ingredients
    // ==========================================

    @GetMapping
    public ResponseEntity<List<IngredientsItem>> getIngredients(
            @RequestHeader("Authorization") String jwt) throws Exception {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        List<IngredientsItem> ingredients =
            ingredientsService.findRestaurantsIngredients(
                restaurant.getId()
            );

        return ResponseEntity.ok(ingredients);
    }

    // ==========================================
    // GET INGREDIENT CATEGORIES
    // GET /api/owner/ingredients/categories
    // ==========================================

    @GetMapping("/categories")
    public ResponseEntity<List<IngredientCategory>> getCategories(
            @RequestHeader("Authorization") String jwt) throws Exception {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        List<IngredientCategory> categories =
            ingredientsService.findIngredientsCategoryByRestaurantId(
                restaurant.getId()
            );

        return ResponseEntity.ok(categories);
    }

    // ==========================================
    // CREATE INGREDIENT CATEGORY
    // POST /api/owner/ingredients/categories
    // ==========================================

    @PostMapping("/categories")
    public ResponseEntity<IngredientCategory> createCategory(
            @RequestHeader("Authorization") String jwt,
            @RequestBody CreateIngredientCategoryRequest request)
            throws Exception {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        if (request == null ||
            request.getName() == null ||
            request.getName().trim().isEmpty()) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Category name is required"
            );
        }

        IngredientCategory category =
            ingredientsService.createIngredientsCategory(
                request.getName().trim(),
                restaurant.getId()
            );

        return new ResponseEntity<>(
            category,
            HttpStatus.CREATED
        );
    }

    // ==========================================
    // CREATE INGREDIENT
    // POST /api/owner/ingredients
    // ==========================================

    @PostMapping
    public ResponseEntity<IngredientsItem> createIngredient(
            @RequestHeader("Authorization") String jwt,
            @RequestBody CreateIngredientRequest request)
            throws Exception {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        if (request == null ||
            request.getName() == null ||
            request.getName().trim().isEmpty()) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Ingredient name is required"
            );
        }

        if (request.getIngredientCategoryId() == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Ingredient category is required"
            );
        }

        IngredientCategory category =
            ingredientsService.findIngredientsCategoryById(
                request.getIngredientCategoryId()
            );

        // Verify category belongs to owner's restaurant
        if (category.getRestaurant() == null ||
            !category.getRestaurant().getId().equals(restaurant.getId())) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "This category does not belong to your restaurant"
            );
        }

        IngredientsItem ingredient =
            ingredientsService.createIngredientsItem(
                restaurant.getId(),
                request.getName().trim(),
                request.getIngredientCategoryId()
            );

        return new ResponseEntity<>(
            ingredient,
            HttpStatus.CREATED
        );
    }

    // ==========================================
    // UPDATE INGREDIENT STOCK
    // PUT /api/owner/ingredients/{id}/stock
    // ==========================================

    @PutMapping("/{id}/stock")
    public ResponseEntity<IngredientsItem> updateStock(
            @RequestHeader("Authorization") String jwt,
            @PathVariable Long id) throws Exception {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        List<IngredientsItem> ingredients =
            ingredientsService.findRestaurantsIngredients(
                restaurant.getId()
            );

        boolean belongsToOwner = ingredients.stream()
            .anyMatch(item ->
                item.getId() != null && item.getId().equals(id)
            );

        if (!belongsToOwner) {

            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Ingredient not found in your restaurant"
            );
        }

        IngredientsItem updated =
            ingredientsService.updateStoke(id);

        return ResponseEntity.ok(updated);
    }
}
