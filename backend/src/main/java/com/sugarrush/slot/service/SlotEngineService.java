package com.sugarrush.slot.service;

import com.sugarrush.slot.dto.GameDtos;
import com.sugarrush.slot.engine.PaylineDefinitions;
import com.sugarrush.slot.engine.SlotOutcomeEngine;
import com.sugarrush.slot.exception.GlobalExceptionHandler.ApiException;
import com.sugarrush.slot.model.*;
import com.sugarrush.slot.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

import static com.sugarrush.slot.service.AuthService.round2;

@Service
public class SlotEngineService {

    public static final int ROWS = 3;
    public static final int COLS = 5;
    private static final Duration DAILY_BONUS_COOLDOWN = Duration.ofHours(24);

    // 50 authentic paylines (ported from company/slot)
    public static final List<List<Integer>> PAYLINES = PaylineDefinitions.PAYLINES;

    private final SecureRandom random = new SecureRandom();
    private final UserRepository userRepository;
    private final SlotSymbolRepository symbolRepository;
    private final GameConfigRepository configRepository;
    private final SpinRecordRepository spinRecordRepository;
    private final TransactionRecordRepository transactionRepository;
    private final AuthService authService;
    private final SlotOutcomeEngine outcomeEngine;

    public SlotEngineService(
            UserRepository userRepository,
            SlotSymbolRepository symbolRepository,
            GameConfigRepository configRepository,
            SpinRecordRepository spinRecordRepository,
            TransactionRecordRepository transactionRepository,
            AuthService authService,
            SlotOutcomeEngine outcomeEngine
    ) {
        this.userRepository = userRepository;
        this.symbolRepository = symbolRepository;
        this.configRepository = configRepository;
        this.spinRecordRepository = spinRecordRepository;
        this.transactionRepository = transactionRepository;
        this.authService = authService;
        this.outcomeEngine = outcomeEngine;
    }

    public GameConfig getOrCreateConfig() {
        return configRepository.findById(GameConfig.DEFAULT_ID)
                .orElseGet(() -> configRepository.save(new GameConfig()));
    }

    public GameDtos.GameConfigResponse getPublicConfig() {
        GameConfig config = getOrCreateConfig();
        List<SlotSymbol> symbols = symbolRepository.findAllByOrderBySortOrderAsc();
        return new GameDtos.GameConfigResponse(config, symbols, PAYLINES);
    }

    public GameDtos.SpinResponse spin(String userId, GameDtos.SpinRequest request) {
        GameConfig config = getOrCreateConfig();
        if (config.isMaintenanceMode()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Slot machine is currently under sweet maintenance.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Account is suspended");
        }

        String booster = request.booster() == null ? "NONE" : request.booster().trim().toUpperCase();
        if (!List.of("NONE", "COLOR_BOMB", "SUGAR_2X").contains(booster)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown booster type");
        }

        boolean usingFreeSpin = user.getFreeSpinsRemaining() > 0;
        double effectiveBet;
        if (usingFreeSpin) {
            effectiveBet = user.getFreeSpinsBetAmount() > 0 ? round2(user.getFreeSpinsBetAmount()) : round2(request.betAmount());
            if (effectiveBet < config.getMinBet()) {
                effectiveBet = config.getMinBet();
            }
            user.setFreeSpinsRemaining(user.getFreeSpinsRemaining() - 1);
        } else {
            effectiveBet = round2(request.betAmount());
            if (effectiveBet < config.getMinBet() || effectiveBet > config.getMaxBet()) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        String.format("Bet must be between %.0f and %.0f", config.getMinBet(), config.getMaxBet()));
            }
        }

        if ("COLOR_BOMB".equals(booster)) {
            if (user.getSugarCharge() < 100) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Need 100% Sugar Charge for Color Bomb Booster!");
            }
            user.setSugarCharge(user.getSugarCharge() - 100);
        } else if ("SUGAR_2X".equals(booster)) {
            if (user.getSugarCharge() < 60) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Need 60% Sugar Charge for 2X Multiplier Booster!");
            }
            user.setSugarCharge(user.getSugarCharge() - 60);
        }

        if (!usingFreeSpin) {
            if (user.getBalance() < effectiveBet) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient coin balance! Claim Daily Bonus or lower your bet.");
            }
            user.setBalance(round2(user.getBalance() - effectiveBet));
            user.setTotalWagered(round2(user.getTotalWagered() + effectiveBet));
            config.setTotalBetVolume(round2(config.getTotalBetVolume() + effectiveBet));

            double jackpotContrib = round2(effectiveBet * config.getJackpotContributionRate());
            config.setJackpotPool(round2(config.getJackpotPool() + jackpotContrib));
            config.setUpdatedAt(Instant.now());

            transactionRepository.save(new TransactionRecord(
                    user.getId(),
                    user.getUsername(),
                    "SPIN_BET",
                    -effectiveBet,
                    user.getBalance(),
                    "Spin wager (" + booster + ")"
            ));
        }

        List<SlotSymbol> activeSymbols = symbolRepository.findByActiveTrueOrderBySortOrderAsc();
        if (activeSymbols.isEmpty()) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "No active slot symbols configured");
        }
        Map<String, SlotSymbol> symbolMap = new HashMap<>();
        for (SlotSymbol s : activeSymbols) {
            symbolMap.put(s.getCode(), s);
        }

        String wildCode = activeSymbols.stream().filter(SlotSymbol::isWild).map(SlotSymbol::getCode).findFirst().orElse("WILD_PEPPERMINT");
        String scatterCode = activeSymbols.stream().filter(SlotSymbol::isScatter).map(SlotSymbol::getCode).findFirst().orElse("SCATTER_COLOR_BOMB");

        SlotOutcomeEngine.GeneratedSpinOutcome outcome = outcomeEngine.generateOutcome(
                config, symbolMap, wildCode, scatterCode, effectiveBet, usingFreeSpin, booster
        );

        double stepTotalWin = round2(outcome.lineWinAmount() + outcome.coinBonusAmount());
        boolean triggeredJackpot = outcome.jackpotWinAmount() > 0;
        double jackpotWonAmount = round2(outcome.jackpotWinAmount());
        double totalWin = round2(outcome.totalPayout());

        if (triggeredJackpot) {
            config.setJackpotPool(config.getJackpotSeedAmount());
            config.setUpdatedAt(Instant.now());
        }

        String callout = "";
        if (triggeredJackpot) {
            callout = "GRAND JACKPOT!";
        } else if (outcome.triggeredFeature()) {
            callout = "FREE SPINS!";
        } else if (stepTotalWin >= effectiveBet * 5.0) {
            callout = "SUGAR RUSH!";
        } else if (stepTotalWin >= effectiveBet * 1.25) {
            callout = "DELICIOUS!";
        } else if (stepTotalWin > 0) {
            callout = "Sweet!";
        }

        SpinRecord.CascadeStep step = new SpinRecord.CascadeStep();
        step.setStepIndex(0);
        step.setGrid(outcome.gridCodes());
        step.setWinningLines(outcome.winningLines());
        step.setWinningCells(outcome.winningCells());
        step.setStepBaseWin(stepTotalWin);
        step.setMultiplier(1.0);
        step.setStepWin(stepTotalWin);
        step.setCallout(callout);
        List<SpinRecord.CascadeStep> cascadeSteps = List.of(step);

        int scatterCount = outcome.coinCount();
        int triggeredFreeSpins = outcome.freeSpinsAwarded();
        int bonusPicksEarned = 0;
        if (outcome.triggeredFeature() && triggeredFreeSpins > 0) {
            bonusPicksEarned = 1;
            user.setFreeSpinsRemaining(user.getFreeSpinsRemaining() + triggeredFreeSpins);
            user.setFreeSpinsBetAmount(effectiveBet);
            user.setBonusPicksAvailable(user.getBonusPicksAvailable() + bonusPicksEarned);
        }

        config.setTotalSpinsCount(config.getTotalSpinsCount() + 1);
        if (totalWin > 0) {
            config.setTotalWinsCount(config.getTotalWinsCount() + 1);
            config.setTotalPayoutVolume(round2(config.getTotalPayoutVolume() + totalWin));
            user.setBalance(round2(user.getBalance() + totalWin));
            user.setTotalWon(round2(user.getTotalWon() + totalWin));

            String winDesc = triggeredJackpot
                    ? String.format("GRAND JACKPOT + Slot Win (%.2f coins)!", totalWin)
                    : (outcome.coinBonusAmount() > 0 && outcome.lineWinAmount() > 0)
                        ? String.format("50-Line Win (%.2f) + Cash-on-Reels Bonus (%.2f)", outcome.lineWinAmount(), outcome.coinBonusAmount())
                        : (outcome.coinBonusAmount() > 0)
                            ? String.format("Cash-on-Reels Coin Bonus (%.2f coins)", outcome.coinBonusAmount())
                            : String.format("50-Line Win (%d winning line(s))", outcome.winningLines().size());

            transactionRepository.save(new TransactionRecord(
                    user.getId(),
                    user.getUsername(),
                    triggeredJackpot ? "JACKPOT_WIN" : "SPIN_WIN",
                    totalWin,
                    user.getBalance(),
                    winDesc
            ));
        }

        // Update Sugar Charge & XP / Level
        int extraCascades = outcome.winningLines().size() >= 3 ? 1 : 0;
        if ("NONE".equals(booster)) {
            int chargeGain = 15 + extraCascades * 10;
            user.setSugarCharge(Math.min(100, user.getSugarCharge() + chargeGain));
        }

        long xpGained = Math.max(12L, Math.round(effectiveBet / 2.0) + Math.round(totalWin / 5.0) + extraCascades * 15L);
        user.setXp(user.getXp() + xpGained);

        boolean leveledUp = false;
        double levelUpBonus = 0.0;
        while (user.getXp() >= (long) user.getLevel() * 250L) {
            user.setXp(user.getXp() - (long) user.getLevel() * 250L);
            user.setLevel(user.getLevel() + 1);
            leveledUp = true;
            double bonus = user.getLevel() * 200.0;
            levelUpBonus = round2(levelUpBonus + bonus);
            user.setBonusPicksAvailable(user.getBonusPicksAvailable() + 1);
            bonusPicksEarned += 1;
        }
        if (leveledUp && levelUpBonus > 0) {
            user.setBalance(round2(user.getBalance() + levelUpBonus));
            transactionRepository.save(new TransactionRecord(
                    user.getId(),
                    user.getUsername(),
                    "LEVEL_UP_BONUS",
                    levelUpBonus,
                    user.getBalance(),
                    "Reached Sugar Kingdom Level " + user.getLevel() + "!"
            ));
        }

        config.setUpdatedAt(Instant.now());
        user.setUpdatedAt(Instant.now());
        user = userRepository.save(user);
        configRepository.save(config);

        double netProfit = round2(totalWin - (usingFreeSpin ? 0.0 : effectiveBet));
        SpinRecord spinRecord = new SpinRecord();
        spinRecord.setUserId(user.getId());
        spinRecord.setUsername(user.getUsername());
        spinRecord.setBetAmount(effectiveBet);
        spinRecord.setTotalWin(totalWin);
        spinRecord.setNetProfit(netProfit);
        spinRecord.setFreeSpinUsed(usingFreeSpin);
        spinRecord.setBoosterUsed(booster);
        spinRecord.setCascades(cascadeSteps);
        spinRecord.setScatterCount(scatterCount);
        spinRecord.setTriggeredFreeSpins(triggeredFreeSpins);
        spinRecord.setTriggeredJackpot(triggeredJackpot);
        spinRecord.setJackpotWonAmount(jackpotWonAmount);
        spinRecord.setBonusPicksEarned(bonusPicksEarned);
        spinRecord.setXpGained(xpGained);
        spinRecord.setBalanceAfter(user.getBalance());
        spinRecord.setCreatedAt(Instant.now());
        spinRecord = spinRecordRepository.save(spinRecord);

        return new GameDtos.SpinResponse(
                spinRecord,
                authService.toProfile(user),
                config.getJackpotPool(),
                leveledUp,
                user.getLevel(),
                levelUpBonus
        );
    }

    public GameDtos.DailyBonusResponse claimDailyBonus(String userId) {
        GameConfig config = getOrCreateConfig();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));

        Instant now = Instant.now();
        if (user.getDailyBonusLastClaimedAt() != null
                && user.getDailyBonusLastClaimedAt().plus(DAILY_BONUS_COOLDOWN).isAfter(now)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Daily Sugar Bonus already claimed! Come back later.");
        }

        double bonus = round2(config.getDailyBonusCoins());
        user.setBalance(round2(user.getBalance() + bonus));
        user.setFreeSpinsRemaining(user.getFreeSpinsRemaining() + 2);
        user.setSugarCharge(Math.min(100, user.getSugarCharge() + 30));
        user.setDailyBonusLastClaimedAt(now);
        user.setUpdatedAt(now);
        user = userRepository.save(user);

        transactionRepository.save(new TransactionRecord(
                user.getId(),
                user.getUsername(),
                "DAILY_BONUS",
                bonus,
                user.getBalance(),
                "Daily Sugar Bonus (+2 Free Spins)"
        ));

        return new GameDtos.DailyBonusResponse(bonus, authService.toProfile(user));
    }

    public GameDtos.BonusPickResponse pickBonusBox(String userId, int boxIndex) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getBonusPicksAvailable() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No Bonus Candy Picks available yet. Level up or land 3+ Color Bombs!");
        }

        List<Double> prizePool = new ArrayList<>(List.of(150.0, 300.0, 500.0, 750.0, 1200.0, 2500.0));
        Collections.shuffle(prizePool, random);

        double prizeCoins = prizePool.get(boxIndex);
        int bonusSpins = prizeCoins >= 1200.0 ? 3 : (prizeCoins >= 500.0 ? 1 : 0);

        user.setBonusPicksAvailable(user.getBonusPicksAvailable() - 1);
        user.setBalance(round2(user.getBalance() + prizeCoins));
        user.setFreeSpinsRemaining(user.getFreeSpinsRemaining() + bonusSpins);
        user.setUpdatedAt(Instant.now());
        user = userRepository.save(user);

        transactionRepository.save(new TransactionRecord(
                user.getId(),
                user.getUsername(),
                "BONUS_PICK",
                prizeCoins,
                user.getBalance(),
                String.format("Candy Mystery Box #%d (+%d Free Spins)", boxIndex + 1, bonusSpins)
        ));

        return new GameDtos.BonusPickResponse(
                boxIndex,
                prizeCoins,
                bonusSpins,
                prizePool,
                authService.toProfile(user)
        );
    }

    public List<SpinRecord> getPlayerSpins(String userId) {
        return spinRecordRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, 25));
    }

    public List<TransactionRecord> getPlayerTransactions(String userId) {
        return transactionRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, 30));
    }

    public List<GameDtos.LeaderboardEntry> getLeaderboard() {
        return userRepository.findTop10ByRoleOrderByTotalWonDesc("PLAYER").stream()
                .map(u -> new GameDtos.LeaderboardEntry(u.getUsername(), u.getLevel(), round2(u.getTotalWon()), u.getXp()))
                .toList();
    }
}
