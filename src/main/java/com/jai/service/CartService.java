
package com.jai.service;

import java.util.List;

import com.jai.Exception.CartException;
import com.jai.Exception.CartItemException;
import com.jai.Exception.FoodException;
import com.jai.Exception.UserException;
import com.jai.model.Cart;
import com.jai.model.CartItem;
import com.jai.request.AddCartItemRequest;

public interface CartService {

    CartItem addItemToCart(
            AddCartItemRequest req,
            String jwt)
            throws UserException, FoodException, CartException, CartItemException;

    CartItem updateCartItemQuantity(
            Long cartItemId,
            int quantity)
            throws CartItemException;

    Cart removeItemFromCart(
            Long cartItemId,
            String jwt)
            throws UserException, CartException, CartItemException;

    Long calculateCartTotals(Cart cart) throws UserException;

    Cart findCartById(Long id) throws CartException;

    Cart findCartByUserId(Long userId)
            throws CartException, UserException;

    Cart clearCart(Long userId)
            throws CartException, UserException;

    // Remove only items included in the checkout
    void removeCheckoutItems(Long userId, List<Long> cartItemIds)
            throws CartException, UserException;
}
