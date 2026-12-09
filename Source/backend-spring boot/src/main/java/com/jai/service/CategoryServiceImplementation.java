
package com.jai.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jai.Exception.RestaurantException;
import com.jai.model.Category;
import com.jai.model.Restaurant;
import com.jai.repository.CategoryRepository;
import com.jai.repository.foodRepository;

@Service
public class CategoryServiceImplementation implements CategoryService {

    private final RestaurantService restaurantService;
    private final CategoryRepository categoryRepository;
    private final foodRepository foodRepository;

    public CategoryServiceImplementation(
            RestaurantService restaurantService,
            CategoryRepository categoryRepository,
            foodRepository foodRepository) {

        this.restaurantService = restaurantService;
        this.categoryRepository = categoryRepository;
        this.foodRepository = foodRepository;
    }

    @Override
    @Transactional
    public Category createCategory(String name, Long userId)
            throws RestaurantException {

        Restaurant restaurant =
                restaurantService.getRestaurantsByUserId(userId);

        Category category = new Category();
        category.setName(name.trim());
        category.setRestaurant(restaurant);

        return categoryRepository.save(category);
    }

    @Override
    public List<Category> findCategoryByRestaurantId(Long restaurantId)
            throws RestaurantException {

        restaurantService.findRestaurantById(restaurantId);

        return categoryRepository.findByRestaurantId(restaurantId);
    }

    @Override
    public Category findCategoryById(Long id)
            throws RestaurantException {

        Optional<Category> category = categoryRepository.findById(id);

        if (category.isEmpty()) {
            throw new RestaurantException(
                    "Category not found with id " + id);
        }

        return category.get();
    }

    @Override
    @Transactional
    public Category updateCategory(
            Long id,
            String name,
            Long restaurantId)
            throws RestaurantException {

        Category category = findCategoryById(id);

        if (category.getRestaurant() == null
                || !category.getRestaurant().getId().equals(restaurantId)) {

            throw new RestaurantException(
                    "You cannot update another restaurant's category");
        }

        category.setName(name.trim());

        return categoryRepository.save(category);
    }

    @Override
    @Transactional
    public void deleteCategory(Long id, Long restaurantId)
            throws RestaurantException {

        Category category = findCategoryById(id);

        if (category.getRestaurant() == null
                || !category.getRestaurant().getId().equals(restaurantId)) {

            throw new RestaurantException(
                    "You cannot delete another restaurant's category");
        }

        long foodCount = foodRepository.countByFoodCategoryId(id);

        if (foodCount > 0) {
            throw new RestaurantException(
                    "This category contains " + foodCount
                    + " food item(s). Move or delete them before deleting category.");
        }

        categoryRepository.delete(category);
    }
}
