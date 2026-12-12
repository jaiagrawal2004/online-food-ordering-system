
package com.jai.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jai.Exception.RestaurantException;
import com.jai.dto.RestaurantDto;
import com.jai.model.Address;
import com.jai.model.Restaurant;
import com.jai.model.User;
import com.jai.repository.AddressRepository;
import com.jai.repository.RestaurantRepository;
import com.jai.repository.UserRepository;
import com.jai.request.CreateRestaurantRequest;

@Service
public class RestaurantServiceImplementation implements RestaurantService {

    private final RestaurantRepository restaurantRepository;
    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    public RestaurantServiceImplementation(
            RestaurantRepository restaurantRepository,
            AddressRepository addressRepository,
            UserRepository userRepository) {

        this.restaurantRepository = restaurantRepository;
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public Restaurant createRestaurant(CreateRestaurantRequest req, User user) {

        Address address = new Address();
        address.setCity(req.getAddress().getCity());
        address.setCountry(req.getAddress().getCountry());
        address.setFullName(req.getAddress().getFullName());
        address.setPostalCode(req.getAddress().getPostalCode());
        address.setState(req.getAddress().getState());
        address.setStreetAddress(req.getAddress().getStreetAddress());

        Address savedAddress = addressRepository.save(address);

        Restaurant restaurant = new Restaurant();

        restaurant.setAddress(savedAddress);
        restaurant.setContactInformation(req.getContactInformation());
        restaurant.setCuisineType(req.getCuisineType());
        restaurant.setDescription(req.getDescription());
        restaurant.setImages(req.getImages());
        restaurant.setName(req.getName());
        restaurant.setOpeningHours(req.getOpeningHours());
        restaurant.setRegistrationDate(req.getRegistrationDate());
        restaurant.setOwner(user);

        return restaurantRepository.save(restaurant);
    }

    @Override
    public Restaurant updateRestaurant(
            Long restaurantId,
            CreateRestaurantRequest updatedReq) throws RestaurantException {

        Restaurant restaurant = findRestaurantById(restaurantId);

        if (updatedReq.getCuisineType() != null) {
            restaurant.setCuisineType(updatedReq.getCuisineType());
        }

        if (updatedReq.getDescription() != null) {
            restaurant.setDescription(updatedReq.getDescription());
        }

        return restaurantRepository.save(restaurant);
    }

    @Override
    public Restaurant findRestaurantById(Long restaurantId)
            throws RestaurantException {

        return restaurantRepository.findById(restaurantId)
                .orElseThrow(() ->
                        new RestaurantException(
                                "Restaurant with id " + restaurantId + " not found"));
    }

    @Override
    public void deleteRestaurant(Long restaurantId)
            throws RestaurantException {

        Restaurant restaurant = findRestaurantById(restaurantId);
        restaurantRepository.delete(restaurant);
    }

    @Override
    public List<Restaurant> getAllRestaurant() {
        return restaurantRepository.findAll();
    }

    @Override
    public Restaurant getRestaurantsByUserId(Long userId)
            throws RestaurantException {

        Restaurant restaurant = restaurantRepository.findByOwnerId(userId);

        if (restaurant == null) {
            throw new RestaurantException(
                    "Restaurant not found for user id: " + userId);
        }

        return restaurant;
    }

    @Override
    public List<Restaurant> searchRestaurant(String keyword) {
        return restaurantRepository.findBySearchQuery(keyword);
    }

    @Override
    @Transactional
    public RestaurantDto addToFavorites(Long restaurantId, User user)
            throws RestaurantException {

        Restaurant restaurant = findRestaurantById(restaurantId);

        RestaurantDto dto = new RestaurantDto();
        dto.setTitle(restaurant.getName());
        dto.setImages(restaurant.getImages());
        dto.setId(restaurant.getId());
        dto.setDescription(restaurant.getDescription());

        List<RestaurantDto> favorites = user.getFavorites();

        if (favorites == null) {
            favorites = new ArrayList<>();
            user.setFavorites(favorites);
        }

        boolean isFavorited = favorites.stream()
                .anyMatch(favorite ->
                        favorite.getId() != null
                                && favorite.getId().equals(restaurantId));

        if (isFavorited) {
            favorites.removeIf(favorite ->
                    favorite.getId() != null
                            && favorite.getId().equals(restaurantId));
        } else {
            favorites.add(dto);
        }

        userRepository.save(user);

        return dto;
    }

    @Override
    public Restaurant updateRestaurantStatus(Long id)
            throws RestaurantException {

        Restaurant restaurant = findRestaurantById(id);
        restaurant.setOpen(!restaurant.isOpen());

        return restaurantRepository.save(restaurant);
    }
}
