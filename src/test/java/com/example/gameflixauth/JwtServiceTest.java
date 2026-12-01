package com.example.gameflixauth;

import com.example.gameflixauth.service.JwtService;
import org.junit.jupiter.api.Test;
import com.auth0.jwt.exceptions.JWTVerificationException;

import static org.junit.jupiter.api.Assertions.*;

public class JwtServiceTest {

    private JwtService jwtService =
            new JwtService("gameflix-test-secret", 3600000);

    @Test
    void testGenerateToken() {
        String token = jwtService.generateToken("test@test.com");
        assertNotNull(token);
        assertFalse(token.isEmpty());
    }

    @Test
    void testValidToken() {
        String token = jwtService.generateToken("test@test.com");
        String email = jwtService.validateAndGetEmail(token);
        assertEquals("test@test.com", email);
    }

    @Test
    void testInvalidToken() {
        assertThrows(JWTVerificationException.class, () -> {
            jwtService.validateAndGetEmail("invalid-token");
        });
    }
}