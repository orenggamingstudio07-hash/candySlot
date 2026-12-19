package com.sugarrush.slot.controller;

import com.sugarrush.slot.dto.GameDtos;
import com.sugarrush.slot.model.SpinRecord;
import com.sugarrush.slot.model.TransactionRecord;
import com.sugarrush.slot.security.AuthenticatedUser;
import com.sugarrush.slot.service.SlotEngineService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/game")
public class GameController {

    private final SlotEngineService slotEngineService;

    public GameController(SlotEngineService slotEngineService) {
        this.slotEngineService = slotEngineService;
    }

    @GetMapping("/config")
    public GameDtos.GameConfigResponse getConfig() {
        return slotEngineService.getPublicConfig();
    }

    @PostMapping("/spin")
    public GameDtos.SpinResponse spin(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody GameDtos.SpinRequest request
    ) {
        return slotEngineService.spin(user.userId(), request);
    }

    @PostMapping("/daily-bonus")
    public GameDtos.DailyBonusResponse claimDailyBonus(@AuthenticationPrincipal AuthenticatedUser user) {
        return slotEngineService.claimDailyBonus(user.userId());
    }

    @PostMapping("/bonus-pick")
    public GameDtos.BonusPickResponse pickBonusBox(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody GameDtos.BonusPickRequest request
    ) {
        return slotEngineService.pickBonusBox(user.userId(), request.boxIndex());
    }

    @GetMapping("/history")
    public List<SpinRecord> getHistory(@AuthenticationPrincipal AuthenticatedUser user) {
        return slotEngineService.getPlayerSpins(user.userId());
    }

    @GetMapping("/transactions")
    public List<TransactionRecord> getTransactions(@AuthenticationPrincipal AuthenticatedUser user) {
        return slotEngineService.getPlayerTransactions(user.userId());
    }

    @GetMapping("/leaderboard")
    public List<GameDtos.LeaderboardEntry> getLeaderboard() {
        return slotEngineService.getLeaderboard();
    }
}
