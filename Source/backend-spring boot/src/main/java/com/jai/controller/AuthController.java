
package com.jai.controller;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.UserException;
import com.jai.config.JwtProvider;
import com.jai.domain.USER_ROLE;
import com.jai.model.Cart;
import com.jai.model.PasswordResetToken;
import com.jai.model.User;
import com.jai.repository.CartRepository;
import com.jai.repository.UserRepository;
import com.jai.request.LoginRequest;
import com.jai.request.ResetPasswordRequest;
import com.jai.response.ApiResponse;
import com.jai.response.AuthResponse;
import com.jai.service.CustomerUserServiceImplementation;
import com.jai.service.PasswordResetTokenService;
import com.jai.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final CustomerUserServiceImplementation customUserDetails;
    private final CartRepository cartRepository;
    private final PasswordResetTokenService passwordResetTokenService;
    private final UserService userService;

    public AuthController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtProvider jwtProvider,
            CustomerUserServiceImplementation customUserDetails,
            CartRepository cartRepository,
            PasswordResetTokenService passwordResetTokenService,
            UserService userService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtProvider = jwtProvider;
        this.customUserDetails = customUserDetails;
        this.cartRepository = cartRepository;
        this.passwordResetTokenService = passwordResetTokenService;
        this.userService = userService;
    }

    // ================= SIGNUP =================

    @Transactional
    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> createUserHandler(
            @Valid @RequestBody User user) throws UserException {

        String fullName = user.getFullName();

        if (fullName == null || fullName.isBlank()) {
            throw new UserException("Full name is required");
        }

        fullName = fullName.trim();

        if (fullName.length() < 2) {
            throw new UserException(
                    "Full name must contain at least 2 characters");
        }

        String email = user.getEmail();

        if (email == null || email.isBlank()) {
            throw new UserException("Email is required");
        }

        email = email.trim().toLowerCase();

        if (!email.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$")) {
            throw new UserException("Please enter a valid email");
        }

        String password = user.getPassword();

        if (password == null || password.isBlank()) {
            throw new UserException("Password is required");
        }

        if (password.length() < 8) {
            throw new UserException(
                    "Password must contain at least 8 characters");
        }

        User existingUser = userRepository.findByEmail(email);

        if (existingUser != null) {
            throw new UserException("Email is already registered");
        }

        USER_ROLE role = USER_ROLE.ROLE_CUSTOMER;

        User createdUser = new User();

        createdUser.setFullName(fullName);
        createdUser.setEmail(email);
        createdUser.setPassword(passwordEncoder.encode(password));
        createdUser.setRole(role);
        createdUser.setStatus("ACTIVE");

        User savedUser = userRepository.save(createdUser);

        Cart cart = new Cart();
        cart.setCustomer(savedUser);
        cartRepository.save(cart);

        List<GrantedAuthority> authorities = new ArrayList<>();

        authorities.add(
                new SimpleGrantedAuthority(role.toString()));

        Authentication authentication =
                new UsernamePasswordAuthenticationToken(
                        email,
                        null,
                        authorities
                );

        SecurityContextHolder.getContext()
                .setAuthentication(authentication);

        String token = jwtProvider.generateToken(authentication);

        AuthResponse authResponse = new AuthResponse();

        authResponse.setMessage("Registration Successful");
        authResponse.setJwt(token);
        authResponse.setRole(savedUser.getRole());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(authResponse);
    }

    // ================= SIGNIN =================

    @PostMapping("/signin")
    public ResponseEntity<AuthResponse> signin(
            @RequestBody LoginRequest loginRequest) {

        if (loginRequest == null) {
            throw new BadCredentialsException(
                    "Login details are required");
        }

        String username = loginRequest.getEmail();

        if (username != null) {
            username = username.trim().toLowerCase();
        }

        String password = loginRequest.getPassword();

        Authentication authentication =
                authenticate(username, password);

        SecurityContextHolder.getContext()
                .setAuthentication(authentication);

        String token = jwtProvider.generateToken(authentication);

        Collection<? extends GrantedAuthority> authorities =
                authentication.getAuthorities();

        String roleName = authorities.stream()
                .map(GrantedAuthority::getAuthority)
                .filter(role -> role.startsWith("ROLE_"))
                .findFirst()
                .orElseThrow(() ->
                        new BadCredentialsException(
                                "User role not found"));

        USER_ROLE role;

        try {
            role = USER_ROLE.valueOf(roleName);
        } catch (IllegalArgumentException ex) {
            throw new BadCredentialsException("Invalid user role");
        }

        AuthResponse authResponse = new AuthResponse();

        authResponse.setMessage("Login Successful");
        authResponse.setJwt(token);
        authResponse.setRole(role);

        return ResponseEntity.ok(authResponse);
    }

    // ================= AUTHENTICATION =================

    private Authentication authenticate(
            String username,
            String password) {

        if (username == null || username.isBlank()
                || password == null || password.isBlank()) {

            System.out.println(
                    "LOGIN CHECK: Email or password missing");

            throw new BadCredentialsException(
                    "Email and password are required");
        }

        UserDetails userDetails;

        try {

            userDetails =
                    customUserDetails.loadUserByUsername(username);

            System.out.println("LOGIN CHECK: User found");

            System.out.println("LOGIN CHECK: Username = "
                    + userDetails.getUsername());

            System.out.println("LOGIN CHECK: Authorities = "
                    + userDetails.getAuthorities());

        } catch (Exception e) {

            System.out.println(
                    "LOGIN CHECK: User lookup failed = "
                    + e.getClass().getSimpleName());

            throw e;
        }

        // Temporary safe diagnostic logs
        System.out.println("LOGIN CHECK: Password length = "
                + password.length());

        String storedHash = userDetails.getPassword();

        System.out.println("LOGIN CHECK: Stored hash length = "
                + (storedHash == null ? 0 : storedHash.length()));

        System.out.println("LOGIN CHECK: Hash prefix = "
                + (storedHash != null && storedHash.length() >= 4
                        ? storedHash.substring(0, 4)
                        : "INVALID"));

        boolean passwordMatches =
                passwordEncoder.matches(password, storedHash);

        System.out.println("LOGIN CHECK: Password matches = "
                + passwordMatches);

        if (!passwordMatches) {
            throw new BadCredentialsException(
                    "Invalid email or password");
        }

        return new UsernamePasswordAuthenticationToken(
                userDetails.getUsername(),
                null,
                userDetails.getAuthorities()
        );
    }

    // ================= RESET PASSWORD =================

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse> resetPassword(
            @RequestBody ResetPasswordRequest req)
            throws UserException {

        if (req == null || req.getToken() == null
                || req.getToken().isBlank()) {

            throw new UserException("Reset token is required");
        }

        if (req.getPassword() == null
                || req.getPassword().length() < 8) {

            throw new UserException(
                    "Password must contain at least 8 characters");
        }

        PasswordResetToken resetToken =
                passwordResetTokenService.findByToken(req.getToken());

        if (resetToken == null) {
            throw new UserException("Invalid reset token");
        }

        if (resetToken.isExpired()) {

            passwordResetTokenService.delete(resetToken);

            throw new UserException("Reset token has expired");
        }

        User resetUser = resetToken.getUser();

        userService.updatePassword(
                resetUser,
                req.getPassword());

        passwordResetTokenService.delete(resetToken);

        ApiResponse response = new ApiResponse();

        response.setMessage("Password updated successfully.");
        response.setStatus(true);

        return ResponseEntity.ok(response);
    }

    // ================= RESET PASSWORD REQUEST =================

    @PostMapping("/reset-password-request")
    public ResponseEntity<ApiResponse> resetPasswordRequest(
            @RequestParam("email") String email)
            throws UserException {

        if (email == null || email.isBlank()) {
            throw new UserException("Email is required");
        }

        email = email.trim().toLowerCase();

        User user = userService.findUserByEmail(email);

        if (user == null) {
            throw new UserException("User not found");
        }

        userService.sendPasswordResetEmail(user);

        ApiResponse response = new ApiResponse();

        response.setMessage(
                "Password reset email sent successfully.");

        response.setStatus(true);

        return ResponseEntity.ok(response);
    }
}
