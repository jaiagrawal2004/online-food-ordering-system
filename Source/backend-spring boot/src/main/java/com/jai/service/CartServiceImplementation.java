
package com.jai.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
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

        if (req == null || req.getMenuItemId() == null
                || req.getQuantity() <= 0) {

            throw new CartItemException(
                    "Please provide valid cart item details");
        }

        User user = userService.findUserProfileByJwt(jwt);

        Food food = menuItemRepository.findById(req.getMenuItemId())
                .orElseThrow(() -> new FoodException(
                        "Food not found with id " + req.getMenuItemId()));

        Cart cart = getOrCreateCart(user);

        if (cart.getItems() == null) {
            cart.setItems(new ArrayList<>());
        }

        // Check if food already exists
        for (CartItem item : cart.getItems()) {

            if (item.getFood() != null
                    && item.getFood().getId().equals(food.getId())) {

                item.setQuantity(
                        item.getQuantity() + req.getQuantity());

                item.setTotalPrice(
                        food.getPrice() * item.getQuantity());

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

        newItem.setIngredients(
                req.getIngredients() != null
                        ? req.getIngredients()
                        : new ArrayList<>());

        newItem.setTotalPrice(
                food.getPrice() * req.getQuantity());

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

        item.setQuantity(quantity);

        item.setTotalPrice(
                item.getFood().getPrice() * quantity);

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

        for (CartItem item : cart.getItems()) {

            if (item.getFood() != null) {
                total += item.getFood().getPrice()
                        * item.getQuantity();
            }
        }

        return total;
    }

    // ================= UPDATE CART TOTAL =================

    private void updateCartTotal(Cart cart) {

        if (cart == null || cart.getItems() == null) {
            return;
        }

        long total = 0L;

        for (CartItem item : cart.getItems()) {

            if (item.getFood() != null) {
                total += item.getFood().getPrice()
                        * item.getQuantity();
            }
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

        cart.getItems().clear();
        cart.setTotal(0L);

        return cartRepository.save(cart);
    }

    // ================= REMOVE CHECKOUT ITEMS =================

    @Override
    @Transactional
    public void removeCheckoutItems(
            Long userId,
            List<Long> cartItemIds)
            throws CartException, UserException {

        if (cartItemIds == null || cartItemIds.isEmpty()) {
            return;
        }

        Cart cart = findCartByUserId(userId);

        cart.getItems().removeIf(
                item -> cartItemIds.contains(item.getId()));

        updateCartTotal(cart);

        cartRepository.save(cart);
    }
}
