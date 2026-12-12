
package com.jai.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.RestaurantException;
import com.jai.Exception.UserException;
import com.jai.model.Category;
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.repository.CategoryRepository;
import com.jai.repository.RestaurantRepository;
import com.jai.service.CategoryService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api")
public class CategoryController {

    private final CategoryService categoryService;
    private final UserService userService;
    private final RestaurantRepository restaurantRepository;
    private final CategoryRepository categoryRepository;

    public CategoryController(
            CategoryService categoryService,
            UserService userService,
            RestaurantRepository restaurantRepository,
            CategoryRepository categoryRepository) {

        this.categoryService = categoryService;
        this.userService = userService;
        this.restaurantRepository = restaurantRepository;
        this.categoryRepository = categoryRepository;
    }

    // EXISTING ADMIN API
    @PostMapping("/admin/category")
    public ResponseEntity<Category> createdCategory(
            @RequestHeader("Authorization") String jwt,
            @RequestBody Category category)
            throws RestaurantException, UserException {

        User user = userService.findUserProfileByJwt(jwt);

        Category created = categoryService.createCategory(
                category.getName(), user.getId());

        return ResponseEntity.ok(created);
    }

    // EXISTING RESTAURANT CATEGORY API
    @GetMapping("/category/restaurant/{id}")
    public ResponseEntity<List<Category>> getRestaurantsCategory(
            @PathVariable Long id,
            @RequestHeader("Authorization") String jwt)
            throws RestaurantException, UserException {

        userService.findUserProfileByJwt(jwt);

        return ResponseEntity.ok(
                categoryService.findCategoryByRestaurantId(id));
    }

    // OWNER RESTAURANT
    private Restaurant getOwnerRestaurant(String jwt)
            throws UserException {

        User user = userService.findUserProfileByJwt(jwt);

        Restaurant restaurant =
                restaurantRepository.findByOwnerId(user.getId());

        if (restaurant == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Restaurant not found for this owner");
        }

        return restaurant;
    }

    // GET OWNER CATEGORIES
    @GetMapping("/owner/categories")
    public ResponseEntity<List<Category>> getOwnerCategories(
            @RequestHeader("Authorization") String jwt)
            throws UserException {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        return ResponseEntity.ok(
                categoryRepository.findByRestaurantId(restaurant.getId()));
    }

    // ADD OWNER CATEGORY
    @PostMapping("/owner/categories")
    public ResponseEntity<Category> addOwnerCategory(
            @RequestHeader("Authorization") String jwt,
            @RequestBody Category request)
            throws UserException, RestaurantException {

        if (request.getName() == null || request.getName().isBlank()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Category name is required");
        }

        Restaurant restaurant = getOwnerRestaurant(jwt);

        Category category = categoryService.createCategory(
                request.getName(), restaurant.getOwner().getId());

        return ResponseEntity.status(HttpStatus.CREATED).body(category);
    }

    // UPDATE OWNER CATEGORY
    @PutMapping("/owner/categories/{id}")
    public ResponseEntity<Category> updateOwnerCategory(
            @RequestHeader("Authorization") String jwt,
            @PathVariable Long id,
            @RequestBody Category request)
            throws UserException, RestaurantException {

        if (request.getName() == null || request.getName().isBlank()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Category name is required");
        }

        Restaurant restaurant = getOwnerRestaurant(jwt);

        Category updated = categoryService.updateCategory(
                id, request.getName(), restaurant.getId());

        return ResponseEntity.ok(updated);
    }

    // DELETE OWNER CATEGORY
    @DeleteMapping("/owner/categories/{id}")
    public ResponseEntity<Void> deleteOwnerCategory(
            @RequestHeader("Authorization") String jwt,
            @PathVariable Long id)
            throws UserException, RestaurantException {

        Restaurant restaurant = getOwnerRestaurant(jwt);

        categoryService.deleteCategory(id, restaurant.getId());

        return ResponseEntity.noContent().build();
    }
}

