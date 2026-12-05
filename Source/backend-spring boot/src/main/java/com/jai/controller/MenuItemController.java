
package com.jai.controller;

import java.util.List;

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

    @GetMapping("/search")
    public ResponseEntity<List<Food>> searchFood(
            @RequestParam String name) {

        List<Food> menuItems = menuItemService.searchFood(name);

        return ResponseEntity.ok(menuItems);
    }

    @GetMapping("/restaurant/{restaurantId}")
    public ResponseEntity<List<Food>> getMenuItemByRestaurantId(
            @PathVariable Long restaurantId,
            @RequestParam boolean vegetarian,
            @RequestParam boolean seasonal,
            @RequestParam boolean nonveg,
            @RequestParam(required = false) String food_category)
            throws FoodException {

        List<Food> menuItems = menuItemService.getRestaurantsFood(
                restaurantId,
                vegetarian,
                nonveg,
                seasonal,
                food_category
        );

        return ResponseEntity.ok(menuItems);
    }
}
