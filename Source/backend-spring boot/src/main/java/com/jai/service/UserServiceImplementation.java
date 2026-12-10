
package com.jai.service;

import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jai.Exception.UserException;
import com.jai.config.JwtProvider;
import com.jai.model.PasswordResetToken;
import com.jai.model.User;
import com.jai.repository.PasswordResetTokenRepository;
import com.jai.repository.UserRepository;

@Service
public class UserServiceImplementation implements UserService {

    private final UserRepository userRepository;
    private final JwtProvider jwtProvider;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final JavaMailSender javaMailSender;

    public UserServiceImplementation(
            UserRepository userRepository,
            JwtProvider jwtProvider,
            PasswordEncoder passwordEncoder,
            PasswordResetTokenRepository passwordResetTokenRepository,
            JavaMailSender javaMailSender) {

        this.userRepository = userRepository;
        this.jwtProvider = jwtProvider;
        this.passwordEncoder = passwordEncoder;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.javaMailSender = javaMailSender;
    }

    // Find user from JWT
    @Override
    public User findUserProfileByJwt(String jwt) throws UserException {

        String email = jwtProvider.getEmailFromJwtToken(jwt);

        User user = userRepository.findByEmail(email);

        if (user == null) {
            throw new UserException(
                    "User does not exist with email " + email);
        }

        return user;
    }

    // Get all users
    @Override
    public List<User> findAllUsers() {
        return userRepository.findAll();
    }

    // Get pending restaurant owners
    @Override
    public List<User> getPenddingRestaurantOwner() {
        return userRepository.getPenddingRestaurantOwners();
    }

    // Update password
    @Override
    public void updatePassword(User user, String newPassword) {

        user.setPassword(passwordEncoder.encode(newPassword));

        userRepository.save(user);
    }

    // Send password reset email
    @Override
    @Transactional
    public void sendPasswordResetEmail(User user) {

        // Delete previous reset tokens
        passwordResetTokenRepository.deleteByUser(user);

        // Generate new token
        String resetToken = generateRandomToken();

        // Set expiry date
        Date expiryDate = calculateExpiryDate();

        // Create reset token object
        PasswordResetToken passwordResetToken =
                new PasswordResetToken(
                        resetToken,
                        user,
                        expiryDate
                );

        // Save token in database
        passwordResetTokenRepository.save(passwordResetToken);

        // Create reset link
        String resetLink =
                "http://127.0.0.1:5500/Source/frontend/reset-password.html?token="
                + resetToken;

        // Send email
        sendEmail(
                user.getEmail(),
                "Password Reset",
                "Click the following link to reset your password:\n\n"
                + resetLink
                + "\n\nThis link will expire in 10 minutes."
        );
    }

    // Send email helper
    private void sendEmail(
            String to,
            String subject,
            String message) {

        SimpleMailMessage mailMessage = new SimpleMailMessage();

        mailMessage.setTo(to);
        mailMessage.setSubject(subject);
        mailMessage.setText(message);

        javaMailSender.send(mailMessage);
    }

    // Generate unique token
    private String generateRandomToken() {
        return UUID.randomUUID().toString();
    }

    // Token expiry: 10 minutes
    private Date calculateExpiryDate() {

        Calendar cal = Calendar.getInstance();

        cal.setTime(new Date());

        cal.add(Calendar.MINUTE, 10);

        return cal.getTime();
    }

    // Find user by email
    @Override
    public User findUserByEmail(String username) throws UserException {

        User user = userRepository.findByEmail(username);

        if (user != null) {
            return user;
        }

        throw new UserException(
                "User does not exist with username " + username
        );
    }
}
