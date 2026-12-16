package com.jai.dto;

import lombok.Data;
import java.util.ArrayList;
import java.util.List;

@Data
public class OwnerRestaurantResponse {
    private Long id;
    private String name;
    private String cuisine;
    private String foodType;
    private String fssaiNumber;
    private String phone;
    private String email;
    private String openingTime;
    private String closingTime;
    private Integer prepTime;
    private Double minOrder;
    private String city;
    private String pincode;
    private String address;
    private List<String> openDays = new ArrayList<>();
    private String description;
    private List<String> images = new ArrayList<>();
    private String imageUrl;
    private Boolean isOpen;
    private Boolean approved;
    private Double rating;
}