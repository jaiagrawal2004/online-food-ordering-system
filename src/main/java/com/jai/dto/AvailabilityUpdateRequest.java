package com.jai.dto;

import lombok.Data;

@Data
public class AvailabilityUpdateRequest {
    private Boolean isOpen;
    private String openingTime;
    private String closingTime;
    private Integer prepTime;
    private Double minOrder;
}