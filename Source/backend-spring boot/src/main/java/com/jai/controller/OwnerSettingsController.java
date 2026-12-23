package com.foodordering.controller;

import java.security.Principal;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.foodordering.dto.OwnerSettingsResponse;

import main.java.com.jai.dto.AvailabilityUpdateRequest;
import main.java.com.jai.dto.PasswordUpdateRequest;
import main.java.com.jai.dto.PayoutUpdateRequest;
import main.java.com.jai.service.OwnerSettingsService;

@RestController
@RequestMapping("/api/owner")
public class OwnerSettingsController {

    private final OwnerSettingsService ownerSettingsService;

    public OwnerSettingsController(OwnerSettingsService ownerSettingsService) {
        this.ownerSettingsService = ownerSettingsService;
    }

    @GetMapping("/settings")
    public ResponseEntity<OwnerSettingsResponse> getSettings(Principal principal) {
        OwnerSettingsResponse response = ownerSettingsService.getOwnerSettings(principal.getName());
        return ResponseEntity.ok(response);
    }

    @PatchMapping(value = "/profile", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity> updateProfile(
            Principal principal,
            @RequestParam("name") String name,
            @RequestParam("cuisine") String cuisine,
            @RequestParam("phone") String phone,
            @RequestParam("email") String email,
            @RequestParam("address") String address,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "image", required = false) MultipartFile image) {

        ownerSettingsService.updateProfile(
                principal.getName(), name, cuisine, phone, email, address, description, image
        );
        return ResponseEntity.ok(Map.of("message", "Restaurant profile updated successfully"));
    }

    @PatchMapping("/availability")
    public ResponseEntity> updateAvailability(
            Principal principal,
            @RequestBody AvailabilityUpdateRequest request) {

        ownerSettingsService.updateAvailability(principal.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Store availability updated"));
    }

    @PatchMapping("/payout")
    public ResponseEntity> updatePayout(
            Principal principal,
            @RequestBody PayoutUpdateRequest request) {

        ownerSettingsService.updatePayout(principal.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Payout details saved"));
    }

    @PatchMapping("/password")
    public ResponseEntity<?> updatePassword(
            Principal principal,
            @RequestBody PasswordUpdateRequest request) {

        try {
            ownerSettingsService.updatePassword(principal.getName(), request);
            return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }
}