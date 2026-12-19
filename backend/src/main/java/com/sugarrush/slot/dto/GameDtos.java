package com.sugarrush.slot.dto;

import com.sugarrush.slot.model.GameConfig;
import com.sugarrush.slot.model.SlotSymbol;
import com.sugarrush.slot.model.SpinRecord;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;

import java.time.Instant;
import java.util.List;

public class GameDtos {

    public record SpinRequest(
            @Positive double betAmount,
            String booster // NONE, COLOR_BOMB, SUGAR_2X
    ) {
    }

    public record SpinResponse(
            SpinRecord spinRecord,
            AuthDtos.UserProfileResponse user,
            double jackpotPool,
            boolean leveledUp,
            int newLevel,
            double levelUpBonus
    ) {
    }

    public record BonusPickRequest(
            @Min(0) @Max(5) int boxIndex
    ) {
    }

    public record BonusPickResponse(
            int chosenIndex,
            double prizeCoins,
            int bonusFreeSpins,
            List<Double> allBoxPrizes,
            AuthDtos.UserProfileResponse user
    ) {
    }

    public record DailyBonusResponse(
            double coinsAwarded,
            AuthDtos.UserProfileResponse user
    ) {
    }

    public record GameConfigResponse(
            GameConfig config,
            List<SlotSymbol> symbols,
            List<List<Integer>> paylines
    ) {
    }

    public record LeaderboardEntry(
            String username,
            int level,
            double totalWon,
            long xp
    ) {
    }
}
