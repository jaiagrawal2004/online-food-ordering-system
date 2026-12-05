package com.jai.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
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
import com.jai.model.User;
import com.jai.request.CreateFoodRequest;
import com.jai.service.CategoryService;
import com.jai.service.FoodService;
import com.jai.service.RestaurantService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/admin/food")
public class AdminMenuItemController {

    private final FoodService menuItemService;
    private final UserService userService;
    private final RestaurantService restaurantService;
    private final CategoryService categoryService;

    public AdminMenuItemController(
            FoodService menuItemService,
            UserService userService,
            RestaurantService restaurantService,
            CategoryService categoryService) {

        this.menuItemService = menuItemService;
        this.userService = userService;
        this.restaurantService = restaurantService;
        this.categoryService = categoryService;
    }

    @PostMapping
    public ResponseEntity<Food> createItem(
            @RequestBody CreateFoodRequest item,
            @RequestHeader("Authorization") String jwt)
            throws FoodException, UserException, RestaurantException {

        User user = userService.findUserProfileByJwt(jwt);

        Category category =
                categoryService.findCategoryById(item.getCategoryId());

        Restaurant restaurant =
                restaurantService.findRestaurantById(item.getRestaurantId());

        Food menuItem = menuItemService.createFood(item, category, restaurant);

        return ResponseEntity.ok(menuItem);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteItem(
            @PathVariable Long id,
            @RequestHeader("Authorization") String jwt)
            throws UserException, FoodException {

        userService.findUserProfileByJwt(jwt);

        menuItemService.deleteFood(id);

        return ResponseEntity.ok("Menu item deleted");
    }

    @GetMapping("/search")
    public ResponseEntity<List<Food>> getMenuItemByName(
            @RequestParam String name) {

        return ResponseEntity.ok(menuItemService.searchFood(name));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Food> updateAvailabilityStatus(
            @PathVariable Long id) throws FoodException {

        Food menuItem = menuItemService.updateAvailibilityStatus(id);

        return ResponseEntity.ok(menuItem);
    }
}