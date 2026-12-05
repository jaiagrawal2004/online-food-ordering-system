
package com.jai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jai.model.Order;

public interface OrderRepository extends JpaRepository<Order, Long> {

    // Customer ke saare orders
    @Query("SELECT o FROM Order o WHERE o.customer.id = :userId")
    List<Order> findAllUserOrders(@Param("userId") Long userId);

    // Restaurant ke saare orders
    @Query("SELECT o FROM Order o WHERE o.restaurant.id = :restaurantId")
    List<Order> findOrdersByRestaurantId(
            @Param("restaurantId") Long restaurantId
    );

    // Admin ke liye saare customers ke orders
    @Query("SELECT o FROM Order o ORDER BY o.createdAt DESC")
    List<Order> findAllOrdersForAdmin();
}
