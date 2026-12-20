package com.jai.dto;

import lombok.Data;

@Data
public class OwnerSettingsResponse {
    private String name;
    private String cuisine;
    private String phone;
    private String email;
    private String address;
    private String description;
    private String imageUrl;

    private Boolean isOpen;
    private String openingTime;
    private String closingTime;
    private Integer prepTime;
    private Double minOrder;

    private String accountHolder;
    private String upiId;
    private String ifscCode;
    private String gstNumber;
}