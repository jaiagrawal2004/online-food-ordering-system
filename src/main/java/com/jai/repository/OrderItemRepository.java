package com.jai.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jai.model.OrderItem;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

}
