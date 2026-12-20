
package com.jai.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AdminReviewDto {

    private Long id;
    private String customerName;
    private String customerEmail;
    private String restaurantName;
    private String message;
    private double rating;
    private LocalDateTime createdAt;
}
