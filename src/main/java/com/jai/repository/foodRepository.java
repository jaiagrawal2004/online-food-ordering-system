
package com.jai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jai.model.Food;

public interface foodRepository extends JpaRepository<Food, Long> {

    List<Food> findByRestaurantId(Long restaurantId);

    long countByFoodCategoryId(Long categoryId);

    @Query("""
        SELECT f FROM Food f
        WHERE (
            LOWER(f.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR
            LOWER(f.foodCategory.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
        AND f.restaurant IS NOT NULL
    """)
    List<Food> searchByNameOrCategory(
            @Param("keyword") String keyword
    );
}
