
package com.jai.service;

import java.util.ArrayList;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jai.model.OrderItem;
import com.jai.repository.OrderItemRepository;

@Service
public class OrderItemServiceImplementation implements OrderItemService {

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Override
    @Transactional
    public OrderItem createOrderIem(OrderItem orderItem) {

        if (orderItem == null) {
            throw new IllegalArgumentException(
                    "Order item cannot be null");
        }

        OrderItem newOrderItem = new OrderItem();

        newOrderItem.setFood(orderItem.getFood());

        newOrderItem.setQuantity(orderItem.getQuantity());

        newOrderItem.setTotalPrice(orderItem.getTotalPrice());

        newOrderItem.setIngredients(
                orderItem.getIngredients() == null
                        ? new ArrayList<>()
                        : new ArrayList<>(orderItem.getIngredients())
        );

        newOrderItem.setCartItemId(orderItem.getCartItemId());

        return orderItemRepository.save(newOrderItem);
    }
}
