
package com.jai.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

import javax.crypto.SecretKey;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class JwtTokenValidator extends OncePerRequestFilter {

    // Public authentication APIs par JWT filter nahi chalega
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();

        return path.startsWith("/auth/")
                || path.startsWith("/api/auth/")
                || "OPTIONS".equalsIgnoreCase(request.getMethod());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String jwt = request.getHeader(JwtConstant.JWT_HEADER);

        if (jwt != null && !jwt.isBlank()) {

            if (!jwt.startsWith("Bearer ") || jwt.length() <= 7) {
                throw new BadCredentialsException(
                    "Invalid Authorization header"
                );
            }

            jwt = jwt.substring(7);

            try {
                SecretKey key = Keys.hmacShaKeyFor(
                    JwtConstant.SECRET_KEY.getBytes(StandardCharsets.UTF_8)
                );

                Claims claims = Jwts.parser()
                        .verifyWith(key)
                        .build()
                        .parseSignedClaims(jwt)
                        .getPayload();

                String email = claims.get("email", String.class);
                String authorities = claims.get("authorities", String.class);

                if (email == null || email.isBlank()
                        || authorities == null) {
                    throw new BadCredentialsException("Invalid JWT claims");
                }

                List<GrantedAuthority> auths =
                        AuthorityUtils.commaSeparatedStringToAuthorityList(
                            authorities
                        );

                Authentication authentication =
                        new UsernamePasswordAuthenticationToken(
                                email,
                                null,
                                auths
                        );

                SecurityContextHolder.getContext()
                        .setAuthentication(authentication);

            } catch (BadCredentialsException e) {
                throw e;
            } catch (Exception e) {
                SecurityContextHolder.clearContext();
                throw new BadCredentialsException(
                    "Invalid or expired token", e
                );
            }
        }

        filterChain.doFilter(request, response);
    }
}
