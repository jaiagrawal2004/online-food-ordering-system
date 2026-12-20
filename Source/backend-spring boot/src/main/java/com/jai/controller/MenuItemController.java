
package com.jai.controller;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.FoodException;
import com.jai.model.Food;
import com.jai.service.FoodService;

@RestController
@RequestMapping("/api/food")
public class MenuItemController {

    private final FoodService menuItemService;

    public MenuItemController(FoodService menuItemService) {
        this.menuItemService = menuItemService;
    }

    // SEARCH AVAILABLE FOOD
    @GetMapping("/search")
    public ResponseEntity<List<Food>> searchFood(
            @RequestParam String name) {

        List<Food> menuItems = menuItemService.searchFood(name);

        List<Food> availableFoods = menuItems.stream()
                .filter(Food::isAvailable)
                .collect(Collectors.toList());

        return ResponseEntity.ok(availableFoods);
    }

    // CUSTOMER RESTAURANT FOOD MENU
    @GetMapping("/restaurant/{restaurantId}")
    public ResponseEntity<List<Food>> getMenuItemByRestaurantId(

            @PathVariable Long restaurantId,

            @RequestParam(defaultValue = "false")
            boolean vegetarian,

            @RequestParam(defaultValue = "false")
            boolean seasonal,

            @RequestParam(defaultValue = "false")
            boolean nonveg,

            @RequestParam(required = false)
            String food_category

    ) throws FoodException {

        // Both Veg and Non-Veg selected means show both.
        if (vegetarian && nonveg) {
            vegetarian = false;
            nonveg = false;
        }

        List<Food> menuItems = menuItemService.getRestaurantsFood(
                restaurantId,
                vegetarian,
                nonveg,
                seasonal,
                food_category
        );

        // Hide unavailable food from customers.
        List<Food> availableFoods = menuItems.stream()
                .filter(Food::isAvailable)
                .collect(Collectors.toList());

        return ResponseEntity.ok(availableFoods);
    }
}
