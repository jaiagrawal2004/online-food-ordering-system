
package com.jai.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.jai.Exception.CartException;
import com.jai.Exception.CartItemException;
import com.jai.Exception.FoodException;
import com.jai.Exception.UserException;
import com.jai.model.Cart;
import com.jai.model.CartItem;
import com.jai.model.Food;
import com.jai.model.User;
import com.jai.repository.CartItemRepository;
import com.jai.repository.CartRepository;
import com.jai.repository.foodRepository;
import com.jai.request.AddCartItemRequest;

@Service
public class CartServiceImplementation implements CartService {

    @Autowired
    private CartRepository cartRepository;

    @Autowired
    private UserService userService;

    @Autowired
    private CartItemRepository cartItemRepository;

    @Autowired
    private foodRepository menuItemRepository;

    // ================= ADD ITEM TO CART =================

    @Override
    @Transactional
    public CartItem addItemToCart(
            AddCartItemRequest req,
            String jwt)
            throws UserException, FoodException, CartException, CartItemException {

        if (req == null
                || req.getMenuItemId() == null
                || req.getQuantity() <= 0) {

            throw new CartItemException(
                    "Please provide valid cart item details");
        }

        User user = userService.findUserProfileByJwt(jwt);

        Food food = menuItemRepository.findById(req.getMenuItemId())
                .orElseThrow(() -> new FoodException(
                        "Food not found with id " + req.getMenuItemId()));

        if (food.getPrice() == null || food.getPrice() <= 0) {
            throw new CartItemException("Invalid food price");
        }

        Cart cart = getOrCreateCart(user);

        if (cart.getItems() == null) {
            cart.setItems(new ArrayList<>());
        }

        List<String> requestedIngredients =
                req.getIngredients() != null
                        ? new ArrayList<>(req.getIngredients())
                        : new ArrayList<>();

        // Merge only when food AND ingredients match
        for (CartItem item : cart.getItems()) {

            List<String> existingIngredients =
                    item.getIngredients() != null
                            ? item.getIngredients()
                            : new ArrayList<>();

            if (item.getFood() != null
                    && item.getFood().getId().equals(food.getId())
                    && existingIngredients.equals(requestedIngredients)) {

                int updatedQuantity;

                try {
                    updatedQuantity = Math.addExact(
                            item.getQuantity(), req.getQuantity());
                } catch (ArithmeticException e) {
                    throw new CartItemException(
                            "Cart quantity is too large");
                }

                item.setQuantity(updatedQuantity);

                try {
                    item.setTotalPrice(
                            Math.multiplyExact(
                                    food.getPrice(),
                                    (long) updatedQuantity));
                } catch (ArithmeticException e) {
                    throw new CartItemException(
                            "Cart item amount is too large");
                }

                updateCartTotal(cart);
                cartRepository.save(cart);

                return item;
            }
        }

        // Create new cart item
        CartItem newItem = new CartItem();

        newItem.setCart(cart);
        newItem.setFood(food);
        newItem.setQuantity(req.getQuantity());
        newItem.setIngredients(requestedIngredients);

        try {
            newItem.setTotalPrice(
                    Math.multiplyExact(
                            food.getPrice(),
                            (long) req.getQuantity()));
        } catch (ArithmeticException e) {
            throw new CartItemException(
                    "Cart item amount is too large");
        }

        cart.getItems().add(newItem);

        updateCartTotal(cart);

        cartRepository.save(cart);

        return newItem;
    }

    // ================= GET OR CREATE CART =================

    private Cart getOrCreateCart(User user) {

        Optional<Cart> existingCart =
                cartRepository.findByCustomer_Id(user.getId());

        if (existingCart.isPresent()) {
            return existingCart.get();
        }

        Cart newCart = new Cart();

        newCart.setCustomer(user);
        newCart.setItems(new ArrayList<>());
        newCart.setTotal(0L);

        return cartRepository.save(newCart);
    }

    // ================= UPDATE QUANTITY =================

    @Override
    @Transactional
    public CartItem updateCartItemQuantity(
            Long cartItemId,
            int quantity) throws CartItemException {

        if (cartItemId == null || quantity <= 0) {
            throw new CartItemException(
                    "Quantity must be greater than zero");
        }

        CartItem item = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new CartItemException(
                        "Cart item not found with id " + cartItemId));

        if (item.getFood() == null || item.getCart() == null) {
            throw new CartItemException(
                    "Invalid cart item");
        }

        try {
            item.setTotalPrice(
                    Math.multiplyExact(
                            item.getFood().getPrice(),
                            (long) quantity));
        } catch (ArithmeticException e) {
            throw new CartItemException(
                    "Cart item amount is too large");
        }

        item.setQuantity(quantity);

        Cart cart = item.getCart();

        updateCartTotal(cart);

        cartRepository.save(cart);

        return item;
    }

    // ================= REMOVE ITEM =================

    @Override
    @Transactional
    public Cart removeItemFromCart(
            Long cartItemId,
            String jwt)
            throws UserException, CartException, CartItemException {

        if (cartItemId == null) {
            throw new CartItemException("Invalid cart item ID");
        }

        User user = userService.findUserProfileByJwt(jwt);

        Cart cart = findCartByUserId(user.getId());

        CartItem item = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new CartItemException(
                        "Cart item not found"));

        if (item.getCart() == null
                || !item.getCart().getId().equals(cart.getId())) {

            throw new CartItemException(
                    "Cart item does not belong to your cart");
        }

        cart.getItems().remove(item);

        cartItemRepository.delete(item);

        updateCartTotal(cart);

        return cartRepository.save(cart);
    }

    // ================= CALCULATE TOTAL =================

    @Override
    public Long calculateCartTotals(Cart cart) throws UserException {

        if (cart == null || cart.getItems() == null) {
            return 0L;
        }

        long total = 0L;

        try {
            for (CartItem item : cart.getItems()) {

                if (item.getFood() != null) {

                    long itemTotal = Math.multiplyExact(
                            item.getFood().getPrice(),
                            (long) item.getQuantity());

                    total = Math.addExact(total, itemTotal);
                }
            }
        } catch (ArithmeticException e) {
            throw new UserException(
                    "Cart total amount is too large");
        }

        return total;
    }

    // ================= UPDATE CART TOTAL =================

    private void updateCartTotal(Cart cart) {

        if (cart == null || cart.getItems() == null) {
            return;
        }

        long total = 0L;

        try {
            for (CartItem item : cart.getItems()) {

                if (item.getFood() != null) {

                    long itemTotal = Math.multiplyExact(
                            item.getFood().getPrice(),
                            (long) item.getQuantity());

                    total = Math.addExact(total, itemTotal);
                }
            }
        } catch (ArithmeticException e) {
            throw new IllegalArgumentException(
                    "Cart total amount is too large", e);
        }

        cart.setTotal(total);
    }

    // ================= FIND CART BY ID =================

    @Override
    public Cart findCartById(Long id) throws CartException {

        return cartRepository.findById(id)
                .orElseThrow(() -> new CartException(
                        "Cart not found with id " + id));
    }

    // ================= FIND CART BY USER ID =================

    @Override
    public Cart findCartByUserId(Long userId)
            throws CartException, UserException {

        return cartRepository.findByCustomer_Id(userId)
                .orElseThrow(() -> new CartException(
                        "Cart not found"));
    }

    // ================= CLEAR CART =================

    @Override
    @Transactional
    public Cart clearCart(Long userId)
            throws CartException, UserException {

        Cart cart = findCartByUserId(userId);

        if (cart.getItems() != null) {
            cart.getItems().clear();
        }

        cart.setTotal(0L);

        return cartRepository.save(cart);
    }

    // ================= REMOVE CHECKOUT ITEMS =================

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void removeCheckoutItems(
            Long userId,
            List<Long> cartItemIds)
            throws CartException, UserException {

        if (userId == null) {
            throw new CartException("Invalid user ID");
        }

        if (cartItemIds == null || cartItemIds.isEmpty()) {
            return;
        }

        Cart cart = findCartByUserId(userId);

        if (cart.getItems() == null) {
            return;
        }

        cart.getItems().removeIf(
                item -> cartItemIds.contains(item.getId()));

        updateCartTotal(cart);

        cartRepository.save(cart);
    }
}
