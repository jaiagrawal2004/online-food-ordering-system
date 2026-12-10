package com.jai.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jai.model.PasswordResetToken;
import com.jai.model.User;

public interface PasswordResetTokenRepository
        extends JpaRepository<PasswordResetToken, Integer> {

    PasswordResetToken findByToken(String token);

    void deleteByUser(User user);
}
