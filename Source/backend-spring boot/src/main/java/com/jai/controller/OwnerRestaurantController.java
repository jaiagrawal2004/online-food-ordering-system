
package com.jai.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.RestaurantException;
import com.jai.Exception.UserException;
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.service.RestaurantService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/owner/restaurant")
public class OwnerRestaurantController {

    private final RestaurantService restaurantService;
    private final UserService userService;

    public OwnerRestaurantController(
            RestaurantService restaurantService,
            UserService userService) {

        this.restaurantService = restaurantService;
        this.userService = userService;
    }

    // Get logged-in owner's restaurant
    @GetMapping
    public ResponseEntity<Restaurant> getMyRestaurant(
            @RequestHeader("Authorization") String jwt)
            throws UserException, RestaurantException {

        User user = getValidatedOwner(jwt);

        Restaurant restaurant =
                restaurantService.getRestaurantsByUserId(user.getId());

        return ResponseEntity.ok(restaurant);
    }

    // Toggle logged-in owner's restaurant status
    @PutMapping("/status")
    public ResponseEntity<Restaurant> updateMyRestaurantStatus(
            @RequestHeader("Authorization") String jwt)
            throws UserException, RestaurantException {

        User user = getValidatedOwner(jwt);

        Restaurant restaurant =
                restaurantService.getRestaurantsByUserId(user.getId());

        Restaurant updatedRestaurant =
                restaurantService.updateRestaurantStatus(
                        restaurant.getId());

        return ResponseEntity.ok(updatedRestaurant);
    }

    // Validate logged-in restaurant owner
    private User getValidatedOwner(String jwt)
            throws UserException {

        User user = userService.findUserProfileByJwt(jwt);

        if (user == null
                || user.getRole() == null
                || !"ROLE_RESTAURANT_OWNER".equals(
                        user.getRole().toString())) {

            throw new UserException(
                    "Access denied: Restaurant owner only");
        }

        return user;
    }
}
