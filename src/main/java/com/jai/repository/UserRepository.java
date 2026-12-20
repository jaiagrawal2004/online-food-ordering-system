package com.jai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.jai.model.User;

public interface UserRepository extends JpaRepository<User, Long> {

    @Query("SELECT u FROM User u WHERE u.status = 'PENDING'")
    List<User> getPenddingRestaurantOwners();

    User findByEmail(String username);

    // Admin: get only customer users
    @Query(value = "SELECT * FROM users WHERE role = 'ROLE_CUSTOMER'", nativeQuery = true)
    List<User> getAllCustomers();
}