package com.jai.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jai.model.CartItem;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {



}
