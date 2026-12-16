package com.foodordering.service;

import com.foodordering.dto.AvailabilityUpdateRequest;
import com.foodordering.dto.OwnerSettingsResponse;
import com.foodordering.dto.PasswordUpdateRequest;
import com.foodordering.dto.PayoutUpdateRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class OwnerSettingsService {

    // Inject your RestaurantRepository, UserRepository, and PasswordEncoder here
    private final PasswordEncoder passwordEncoder;

    public OwnerSettingsService(PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
    }

    public OwnerSettingsResponse getOwnerSettings(String ownerEmail) {
        // 1. Fetch Restaurant & Owner entities using ownerEmail
        // Restaurant restaurant = restaurantRepository.findByOwnerEmail(ownerEmail)
        //         .orElseThrow(() -> new RuntimeException("Restaurant not found"));

        OwnerSettingsResponse dto = new OwnerSettingsResponse();
        // 2. Map fields from your entity to dto:
        // dto.setName(restaurant.getName());
        // dto.setCuisine(restaurant.getCuisine());
        // ...
        return dto;
    }

    public void updateProfile(
            String ownerEmail,
            String name,
            String cuisine,
            String phone,
            String email,
            String address,
            String description,
            MultipartFile image) {

        // Restaurant restaurant = restaurantRepository.findByOwnerEmail(ownerEmail)...
        // restaurant.setName(name);
        // restaurant.setCuisine(cuisine);
        // restaurant.setPhone(phone);
        // restaurant.setEmail(email);
        // restaurant.setAddress(address);
        // restaurant.setDescription(description);

        if (image != null && !image.isEmpty()) {
            String savedImagePath = saveImageLocally(image);
            // restaurant.setImageUrl(savedImagePath);
        }

        // restaurantRepository.save(restaurant);
    }

    public void updateAvailability(String ownerEmail, AvailabilityUpdateRequest request) {
        // Restaurant restaurant = restaurantRepository.findByOwnerEmail(ownerEmail)...
        // restaurant.setIsOpen(request.getIsOpen());
        // restaurant.setOpeningTime(request.getOpeningTime());
        // restaurant.setClosingTime(request.getClosingTime());
        // restaurant.setPrepTime(request.getPrepTime());
        // restaurant.setMinOrder(request.getMinOrder());
        // restaurantRepository.save(restaurant);
    }

    public void updatePayout(String ownerEmail, PayoutUpdateRequest request) {
        // Restaurant restaurant = restaurantRepository.findByOwnerEmail(ownerEmail)...
        // restaurant.setAccountHolder(request.getAccountHolder());
        // restaurant.setUpiId(request.getUpiId());
        // restaurant.setIfscCode(request.getIfscCode());
        // restaurant.setGstNumber(request.getGstNumber());
        // restaurantRepository.save(restaurant);
    }

    public void updatePassword(String ownerEmail, PasswordUpdateRequest request) {
        // User owner = userRepository.findByEmail(ownerEmail)
        //         .orElseThrow(() -> new RuntimeException("Owner account not found"));

        // if (!passwordEncoder.matches(request.getCurrentPassword(), owner.getPassword())) {
        //     throw new IllegalArgumentException("Current password is incorrect");
        // }

        // owner.setPassword(passwordEncoder.encode(request.getNewPassword()));
        // userRepository.save(owner);
    }

    private String saveImageLocally(MultipartFile file) {
        try {
            Path uploadDir = Paths.get("uploads/restaurants");
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
            Path targetPath = uploadDir.resolve(filename);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            return "/uploads/restaurants/" + filename;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store restaurant image", e);
        }
    }
}