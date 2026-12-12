
package com.jai.request;

import java.util.List;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import lombok.Data;

@Data
public class AddCartItemRequest {

    @NotNull(message = "Menu item ID is required")
    private Long menuItemId;

    @Positive(message = "Quantity must be greater than zero")
    private int quantity;

    private List<String> ingredients;
}
