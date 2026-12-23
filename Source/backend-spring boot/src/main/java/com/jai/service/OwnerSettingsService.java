package com.jai.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.jai.dto.AvailabilityUpdateRequest;
import com.jai.dto.OwnerSettingsResponse;
import com.jai.dto.PasswordUpdateRequest;
import com.jai.dto.PayoutUpdateRequest;

@Service
public class OwnerSettingsService {

    private final PasswordEncoder passwordEncoder;

    public OwnerSettingsService(PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
    }

    public OwnerSettingsResponse getOwnerSettings(String ownerEmail) {
        OwnerSettingsResponse dto = new OwnerSettingsResponse();
        // TODO: RestaurantRepository aur UserRepository se ownerEmail ke basis par data map karo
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

        if (image != null && !image.isEmpty()) {
            String savedImagePath = saveImageLocally(image);
            // TODO: restaurant.setImageUrl(savedImagePath) aur save karo
        }
    }

    public void updateAvailability(String ownerEmail, AvailabilityUpdateRequest request) {
        // TODO: Restaurant availability fields update karke save karo
    }

    public void updatePayout(String ownerEmail, PayoutUpdateRequest request) {
        // TODO: Payout details update karke save karo
    }

    public void updatePassword(String ownerEmail, PasswordUpdateRequest request) {
        // TODO: User fetch karke passwordEncoder.matches() aur encode() se update karo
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