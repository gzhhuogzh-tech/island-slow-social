package com.island.common.auth;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class TokenServiceTest {

    @Test
    void productionRefusesDefaultSecret() {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("prod");

        assertThrows(IllegalStateException.class,
                () -> new TokenService("island-dev-secret", environment));
    }

    @Test
    void developmentCanUseDefaultSecretAndTokenStillRoundTrips() {
        MockEnvironment environment = new MockEnvironment();
        TokenService tokenService = new TokenService("island-dev-secret", environment);

        Long userId = tokenService.parseUserId(tokenService.issue(42L).token());

        assertEquals(Long.valueOf(42L), userId);
    }
}
