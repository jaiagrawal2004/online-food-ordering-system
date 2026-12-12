package com.jai.controller;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.UserException;
import com.jai.dto.CustomerAdminDto;
import com.jai.model.User;
import com.jai.repository.UserRepository;
import com.jai.service.UserService;

@RestController
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;

    public UserController(
            UserService userService,
            UserRepository userRepository) {
        this.userService = userService;
        this.userRepository = userRepository;
    }

    // Existing profile API
    @GetMapping("/api/users/profile")
    public ResponseEntity<User> getUserProfileHandler(
            @RequestHeader("Authorization") String jwt) throws UserException {

        User user = userService.findUserProfileByJwt(jwt);
        user.setPassword(null);

        return new ResponseEntity<>(user, HttpStatus.ACCEPTED);
    }

    // Admin customers API
    @GetMapping("/api/admin/users/customers")
    public ResponseEntity<List<CustomerAdminDto>> getAllCustomers() {

        List<CustomerAdminDto> customers = userRepository
                .getAllCustomers()
                .stream()
                .map(CustomerAdminDto::new)
                .collect(Collectors.toList());

        return ResponseEntity.ok(customers);
    }
}