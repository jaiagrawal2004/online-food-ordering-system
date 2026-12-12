
package com.jai.controller;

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
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.request.CreateRestaurantRequest;
import com.jai.response.ApiResponse;
import com.jai.service.RestaurantService;
import com.jai.service.UserService;

@RestController
@RequestMapping("/api/admin/restaurants")
public class AdminRestaurantController {

    private final RestaurantService restaurantService;
    private final UserService userService;

    public AdminRestaurantController(
            RestaurantService restaurantService,
            UserService userService) {

        this.restaurantService = restaurantService;
        this.userService = userService;
    }

    @PostMapping
    public ResponseEntity<Restaurant> createRestaurant(
            @RequestBody CreateRestaurantRequest req,
            @RequestHeader("Authorization") String jwt)
            throws UserException {

        User user = userService.findUserProfileByJwt(jwt);

        Restaurant restaurant =
                restaurantService.createRestaurant(req, user);

        return ResponseEntity.status(HttpStatus.CREATED).body(restaurant);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Restaurant> updateRestaurant(
            @PathVariable Long id,
            @RequestBody CreateRestaurantRequest req,
            @RequestHeader("Authorization") String jwt)
            throws RestaurantException, UserException {

        userService.findUserProfileByJwt(jwt);

        Restaurant restaurant =
                restaurantService.updateRestaurant(id, req);

        return ResponseEntity.ok(restaurant);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse> deleteRestaurantById(
            @PathVariable("id") Long restaurantId,
            @RequestHeader("Authorization") String jwt)
            throws RestaurantException, UserException {

        userService.findUserProfileByJwt(jwt);

        restaurantService.deleteRestaurant(restaurantId);

        ApiResponse response =
                new ApiResponse("Restaurant Deleted Successfully", true);

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Restaurant> updateRestaurantStatus(
            @RequestHeader("Authorization") String jwt,
            @PathVariable Long id)
            throws RestaurantException, UserException {

        userService.findUserProfileByJwt(jwt);

        Restaurant restaurant =
                restaurantService.updateRestaurantStatus(id);

        return ResponseEntity.ok(restaurant);
    }

    @GetMapping("/user")
    public ResponseEntity<Restaurant> findRestaurantByUserId(
            @RequestHeader("Authorization") String jwt)
            throws RestaurantException, UserException {

        User user = userService.findUserProfileByJwt(jwt);

        Restaurant restaurant =
                restaurantService.getRestaurantsByUserId(user.getId());

        return ResponseEntity.ok(restaurant);
    }
}
