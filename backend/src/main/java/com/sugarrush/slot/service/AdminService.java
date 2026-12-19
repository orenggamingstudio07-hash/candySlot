package com.sugarrush.slot.service;

import com.sugarrush.slot.dto.AdminDtos;
import com.sugarrush.slot.dto.AuthDtos;
import com.sugarrush.slot.exception.GlobalExceptionHandler.ApiException;
import com.sugarrush.slot.model.*;
import com.sugarrush.slot.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

import static com.sugarrush.slot.service.AuthService.round2;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final SlotSymbolRepository symbolRepository;
    private final GameConfigRepository configRepository;
    private final SpinRecordRepository spinRecordRepository;
    private final TransactionRecordRepository transactionRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final SlotEngineService slotEngineService;
    private final AuthService authService;

    public AdminService(
            UserRepository userRepository,
            SlotSymbolRepository symbolRepository,
            GameConfigRepository configRepository,
            SpinRecordRepository spinRecordRepository,
            TransactionRecordRepository transactionRepository,
            AdminAuditLogRepository auditLogRepository,
            SlotEngineService slotEngineService,
            AuthService authService
    ) {
        this.userRepository = userRepository;
        this.symbolRepository = symbolRepository;
        this.configRepository = configRepository;
        this.spinRecordRepository = spinRecordRepository;
        this.transactionRepository = transactionRepository;
        this.auditLogRepository = auditLogRepository;
        this.slotEngineService = slotEngineService;
        this.authService = authService;
    }

    public Map<String, Object> getDashboardMetrics() {
        GameConfig config = slotEngineService.getOrCreateConfig();
        long totalPlayers = userRepository.countByRole("PLAYER");
        long activePlayers = userRepository.countByRoleAndActiveTrue("PLAYER");
        long totalSpins = spinRecordRepository.count();

        List<User> allPlayers = userRepository.findByRoleOrderByCreatedAtDesc("PLAYER");
        double totalWagered = round2(allPlayers.stream().mapToDouble(User::getTotalWagered).sum());
        double totalPaidOut = round2(allPlayers.stream().mapToDouble(User::getTotalWon).sum());
        double ggr = round2(totalWagered - totalPaidOut);
        double actualRtp = totalWagered > 0 ? round2((totalPaidOut / totalWagered) * 100.0) : 0.0;

        List<SpinRecord> recentSpins = spinRecordRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 30));
        List<SpinRecord> biggestWins = spinRecordRepository.findTop10ByTotalWinGreaterThanOrderByTotalWinDesc(0.0);

        // Build trend series (oldest -> newest)
        List<Map<String, Object>> spinSeries = new ArrayList<>();
        List<SpinRecord> chronological = new ArrayList<>(recentSpins);
        Collections.reverse(chronological);
        for (int i = 0; i < chronological.size(); i++) {
            SpinRecord sr = chronological.get(i);
            spinSeries.add(Map.of(
                    "index", i + 1,
                    "username", sr.getUsername(),
                    "bet", sr.getBetAmount(),
                    "win", sr.getTotalWin(),
                    "cascades", sr.getCascades() != null ? sr.getCascades().size() : 1
            ));
        }

        // Symbol hit distribution across recent spins
        Map<String, Integer> symbolHits = new LinkedHashMap<>();
        for (SpinRecord sr : recentSpins) {
            if (sr.getCascades() != null) {
                for (SpinRecord.CascadeStep step : sr.getCascades()) {
                    if (step.getWinningLines() != null) {
                        for (SpinRecord.WinningLine wl : step.getWinningLines()) {
                            symbolHits.merge(wl.getSymbolCode(), 1, Integer::sum);
                        }
                    }
                }
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalPlayers", totalPlayers);
        result.put("activePlayers", activePlayers);
        result.put("totalSpins", totalSpins);
        result.put("totalWagered", totalWagered);
        result.put("totalPaidOut", totalPaidOut);
        result.put("grossGamingRevenue", ggr);
        result.put("actualRtpPercent", actualRtp);
        result.put("targetRtpPercent", config.getRtpTargetPercent());
        result.put("jackpotPool", config.getJackpotPool());
        result.put("maintenanceMode", config.isMaintenanceMode());
        result.put("spinSeries", spinSeries);
        result.put("symbolHits", symbolHits);
        result.put("biggestWins", biggestWins);
        return result;
    }

    public List<AuthDtos.UserProfileResponse> listPlayers() {
        return userRepository.findByRoleOrderByCreatedAtDesc("PLAYER").stream()
                .map(authService::toProfile)
                .toList();
    }

    public AuthDtos.UserProfileResponse adjustPlayerBalance(String adminUsername, String playerId, AdminDtos.BalanceAdjustRequest req) {
        User player = userRepository.findById(playerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Player not found"));

        String type = req.type().trim().toUpperCase();
        double amount = round2(req.amount());
        if ("CREDIT".equals(type)) {
            player.setBalance(round2(player.getBalance() + amount));
        } else if ("DEBIT".equals(type)) {
            if (player.getBalance() < amount) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot debit more than player's current balance");
            }
            player.setBalance(round2(player.getBalance() - amount));
        } else {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Adjustment type must be CREDIT or DEBIT");
        }

        player.setUpdatedAt(Instant.now());
        player = userRepository.save(player);

        String reason = (req.reason() == null || req.reason().isBlank()) ? "Admin balance adjustment" : req.reason().trim();
        transactionRepository.save(new TransactionRecord(
                player.getId(),
                player.getUsername(),
                "CREDIT".equals(type) ? "ADMIN_CREDIT" : "ADMIN_DEBIT",
                "CREDIT".equals(type) ? amount : -amount,
                player.getBalance(),
                reason
        ));
        auditLogRepository.save(new AdminAuditLog(
                adminUsername,
                "BALANCE_" + type,
                player.getUsername(),
                String.format("%s %.2f coins (%s). New balance: %.2f", type, amount, reason, player.getBalance())
        ));
        return authService.toProfile(player);
    }

    public AuthDtos.UserProfileResponse togglePlayerStatus(String adminUsername, String playerId, boolean active) {
        User player = userRepository.findById(playerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Player not found"));
        player.setActive(active);
        player.setUpdatedAt(Instant.now());
        player = userRepository.save(player);

        auditLogRepository.save(new AdminAuditLog(
                adminUsername,
                active ? "ACTIVATE_PLAYER" : "SUSPEND_PLAYER",
                player.getUsername(),
                "Player status set to " + (active ? "ACTIVE" : "SUSPENDED")
        ));
        return authService.toProfile(player);
    }

    public AuthDtos.UserProfileResponse grantFreeSpins(String adminUsername, String playerId, int freeSpins) {
        User player = userRepository.findById(playerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Player not found"));
        player.setFreeSpinsRemaining(player.getFreeSpinsRemaining() + freeSpins);
        player.setUpdatedAt(Instant.now());
        player = userRepository.save(player);

        auditLogRepository.save(new AdminAuditLog(
                adminUsername,
                "GRANT_FREE_SPINS",
                player.getUsername(),
                "Granted +" + freeSpins + " free spins (total: " + player.getFreeSpinsRemaining() + ")"
        ));
        return authService.toProfile(player);
    }

    public List<SlotSymbol> listSymbols() {
        return symbolRepository.findAllByOrderBySortOrderAsc();
    }

    public SlotSymbol updateSymbol(String adminUsername, String symbolId, AdminDtos.UpdateSymbolRequest req) {
        SlotSymbol symbol = symbolRepository.findById(symbolId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Symbol not found"));
        symbol.setName(req.name().trim());
        symbol.setDescription(req.description());
        symbol.setWeight(req.weight());
        symbol.setPayout3(req.payout3());
        symbol.setPayout4(req.payout4());
        symbol.setPayout5(req.payout5());
        symbol.setActive(req.active());
        symbol = symbolRepository.save(symbol);

        auditLogRepository.save(new AdminAuditLog(
                adminUsername,
                "UPDATE_SYMBOL",
                symbol.getCode(),
                String.format("Weight=%d, Payouts=[%.1f, %.1f, %.1f], Active=%s",
                        symbol.getWeight(), symbol.getPayout3(), symbol.getPayout4(), symbol.getPayout5(), symbol.isActive())
        ));
        return symbol;
    }

    public GameConfig getConfig() {
        return slotEngineService.getOrCreateConfig();
    }

    public GameConfig updateConfig(String adminUsername, AdminDtos.UpdateConfigRequest req) {
        GameConfig config = slotEngineService.getOrCreateConfig();
        config.setRtpTargetPercent(req.rtpTargetPercent());
        config.setMinBet(req.minBet());
        config.setMaxBet(req.maxBet());
        if (req.betSteps() != null && !req.betSteps().isEmpty()) {
            config.setBetSteps(req.betSteps());
        }
        config.setCascadeEnabled(req.cascadeEnabled());
        if (req.cascadeMultipliers() != null && !req.cascadeMultipliers().isEmpty()) {
            config.setCascadeMultipliers(req.cascadeMultipliers());
        }
        config.setJackpotPool(round2(req.jackpotPool()));
        config.setJackpotSeedAmount(round2(req.jackpotSeedAmount()));
        config.setJackpotContributionRate(req.jackpotContributionRate());
        config.setFreeSpinsFor3Scatter(req.freeSpinsFor3Scatter());
        config.setFreeSpinsFor4Scatter(req.freeSpinsFor4Scatter());
        config.setFreeSpinsFor5Scatter(req.freeSpinsFor5Scatter());
        config.setDailyBonusCoins(round2(req.dailyBonusCoins()));
        config.setMaintenanceMode(req.maintenanceMode());
        config.setAnnouncementBanner(req.announcementBanner());
        config.setUpdatedAt(Instant.now());
        config = configRepository.save(config);

        auditLogRepository.save(new AdminAuditLog(
                adminUsername,
                "UPDATE_GAME_CONFIG",
                "default",
                String.format("Jackpot=%.2f, Bet=[%.0f..%.0f], Cascades=%s, Maintenance=%s",
                        config.getJackpotPool(), config.getMinBet(), config.getMaxBet(),
                        config.isCascadeEnabled(), config.isMaintenanceMode())
        ));
        return config;
    }

    public List<SpinRecord> listRecentSpins() {
        return spinRecordRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 60));
    }

    public List<TransactionRecord> listRecentTransactions() {
        return transactionRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 60));
    }

    public List<AdminAuditLog> listAuditLogs() {
        return auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 50));
    }
}
