
package com.jai.service;

import java.util.List;

import com.jai.Exception.RestaurantException;
import com.jai.model.Category;

public interface CategoryService {

    Category createCategory(String name, Long userId)
            throws RestaurantException;

    List<Category> findCategoryByRestaurantId(Long restaurantId)
            throws RestaurantException;

    Category findCategoryById(Long id)
            throws RestaurantException;

    Category updateCategory(Long id, String name, Long restaurantId)
            throws RestaurantException;

    void deleteCategory(Long id, Long restaurantId)
            throws RestaurantException;
}
