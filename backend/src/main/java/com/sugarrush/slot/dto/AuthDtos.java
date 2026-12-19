package com.sugarrush.slot.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 24) String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 64) String password
    ) {
    }

    public record LoginRequest(
            @NotBlank String username,
            @NotBlank String password
    ) {
    }

    public record UserProfileResponse(
            String id,
            String username,
            String email,
            String role,
            double balance,
            double totalWagered,
            double totalWon,
            long xp,
            int level,
            long xpForNextLevel,
            int sugarCharge,
            int freeSpinsRemaining,
            int bonusPicksAvailable,
            boolean dailyBonusAvailable,
            Instant nextDailyBonusAt,
            boolean active,
            Instant createdAt
    ) {
    }

    public record AuthResponse(
            String token,
            UserProfileResponse user
    ) {
    }
}
