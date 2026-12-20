
package com.jai.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.RestaurantException;
import com.jai.Exception.UserException;
import com.jai.dto.RestaurantDto;
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.service.RestaurantService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/restaurants")
public class RestaurantController {

    private final RestaurantService restaurantService;
    private final UserService userService;

    public RestaurantController(
            RestaurantService restaurantService,
            UserService userService) {

        this.restaurantService = restaurantService;
        this.userService = userService;
    }

    @GetMapping("/search")
    public ResponseEntity<List<Restaurant>> findRestaurantByName(
            @RequestParam String keyword) {

        List<Restaurant> restaurants =
                restaurantService.searchRestaurant(keyword);

        return ResponseEntity.ok(restaurants);
    }

    @GetMapping
    public ResponseEntity<List<Restaurant>> getAllRestaurants() {

        List<Restaurant> restaurants =
                restaurantService.getAllRestaurant();

        return ResponseEntity.ok(restaurants);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Restaurant> findRestaurantById(
            @PathVariable Long id) throws RestaurantException {

        Restaurant restaurant =
                restaurantService.findRestaurantById(id);

        return ResponseEntity.ok(restaurant);
    }

    @PutMapping("/{id}/add-favorites")
    public ResponseEntity<RestaurantDto> addToFavorite(
            @RequestHeader("Authorization") String jwt,
            @PathVariable Long id)
            throws RestaurantException, UserException {

        User user = userService.findUserProfileByJwt(jwt);

        RestaurantDto restaurant =
                restaurantService.addToFavorites(id, user);

        return ResponseEntity.ok(restaurant);
    }
}
