
package com.jai.config;

import java.util.Collection;
import java.util.Date;
import java.util.HashSet;
import java.util.Set;

import javax.crypto.SecretKey;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtProvider {

    private final SecretKey key = Keys.hmacShaKeyFor(
        JwtConstant.SECRET_KEY.getBytes(java.nio.charset.StandardCharsets.UTF_8)
    );

    public String generateToken(Authentication auth) {

        Collection<? extends GrantedAuthority> authorities =
                auth.getAuthorities();

        String roles = populateAuthorities(authorities);

        Date now = new Date();
        Date expiry = new Date(now.getTime() + 86400000L);

        return Jwts.builder()
                .issuedAt(now)
                .expiration(expiry)
                .claim("email", auth.getName())
                .claim("authorities", roles)
                .signWith(key)
                .compact();
    }

    public String getEmailFromJwtToken(String jwt) {

        if (jwt == null || jwt.isBlank()) {
            throw new IllegalArgumentException("JWT token is empty");
        }

        // Bearer prefix ho toh remove karo
        if (jwt.startsWith("Bearer ")) {
            jwt = jwt.substring(7);
        }

        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(jwt)
                .getPayload();

        return claims.get("email", String.class);
    }

    public String populateAuthorities(
            Collection<? extends GrantedAuthority> collection) {

        Set<String> auths = new HashSet<>();

        for (GrantedAuthority authority : collection) {
            auths.add(authority.getAuthority());
        }

        return String.join(",", auths);
    }
}
