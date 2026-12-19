package com.sugarrush.slot.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

public class AdminDtos {

    public record BalanceAdjustRequest(
            @Positive double amount,
            @NotBlank String type, // CREDIT or DEBIT
            String reason
    ) {
    }

    public record StatusToggleRequest(
            @NotNull Boolean active
    ) {
    }

    public record GrantFreeSpinsRequest(
            @Min(1) int freeSpins
    ) {
    }

    public record UpdateSymbolRequest(
            @NotBlank String name,
            String description,
            @Min(1) int weight,
            @Min(0) double payout3,
            @Min(0) double payout4,
            @Min(0) double payout5,
            boolean active
    ) {
    }

    public record UpdateConfigRequest(
            double rtpTargetPercent,
            double minBet,
            double maxBet,
            List<Double> betSteps,
            boolean cascadeEnabled,
            List<Double> cascadeMultipliers,
            double jackpotPool,
            double jackpotSeedAmount,
            double jackpotContributionRate,
            int freeSpinsFor3Scatter,
            int freeSpinsFor4Scatter,
            int freeSpinsFor5Scatter,
            double dailyBonusCoins,
            boolean maintenanceMode,
            String announcementBanner
    ) {
    }
}
