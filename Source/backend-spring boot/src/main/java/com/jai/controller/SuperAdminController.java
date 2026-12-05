
package com.jai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jai.model.User;
import com.jai.service.UserService;

@RestController
public class SuperAdminController {

    @Autowired
    private UserService userService;

    @GetMapping("/api/customers")
    public ResponseEntity<List<User>> getAllCustomers() {

        List<User> users = userService.findAllUsers();

        return new ResponseEntity<>(users, HttpStatus.OK);
    }

    @GetMapping("/api/pending-customers")
    public ResponseEntity<List<User>> getPendingRestaurantUsers() {

        List<User> users = userService.getPenddingRestaurantOwner();

        return new ResponseEntity<>(users, HttpStatus.OK);
    }
}
