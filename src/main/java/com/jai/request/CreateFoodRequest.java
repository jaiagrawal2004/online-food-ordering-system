package com.jai.request;

import java.util.List;

import com.jai.model.IngredientsItem;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CreateFoodRequest {

    private String name;
    private String description;
    private Long price;

    private Long categoryId;
    private Long restaurantId;

    private List<String> images;
    private boolean vegetarian;
    private boolean seasonal;

    private List<IngredientsItem> ingredients;
}