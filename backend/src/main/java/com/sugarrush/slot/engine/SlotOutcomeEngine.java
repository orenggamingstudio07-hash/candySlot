package com.sugarrush.slot.engine;

import com.sugarrush.slot.engine.PaylineDefinitions.CellData;
import com.sugarrush.slot.engine.PaylineDefinitions.GridEvaluation;
import com.sugarrush.slot.model.GameConfig;
import com.sugarrush.slot.model.ProfitMode;
import com.sugarrush.slot.model.SlotSymbol;
import com.sugarrush.slot.model.SpinRecord;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.util.*;

/**
 * Generates authentic 5x3 slot outcomes while respecting configured profit margin,
 * ProfitMode protection strategy, hit frequency, feature trigger probability,
 * and max payout multiplier caps (ported from company/slot).
 */
@Component
public class SlotOutcomeEngine {

    private static final String[] REGULAR_HIGH = {
            "JACKPOT_GOLD_BONBON", "STRAWBERRY_HEART", "GRAPE_BEAR", "ORANGE_STAR"
    };
    private static final String[] REGULAR_LOW = {
            "BLUEBERRY_ORB", "APPLE_RING", "LEMON_GEM"
    };
    private static final double[] COIN_BET_FACTORS = {0.5, 1.0, 1.5, 2.0, 3.0, 5.0};

    private final SecureRandom random = new SecureRandom();

    public record GeneratedSpinOutcome(
            List<List<String>> gridCodes,
            List<SpinRecord.WinningLine> winningLines,
            List<SpinRecord.CellPos> winningCells,
            double lineWinAmount,
            double coinBonusAmount,
            double jackpotWinAmount,
            double totalPayout,
            int coinCount,
            boolean triggeredFeature,
            int freeSpinsAwarded
    ) {}

    private enum OutcomeTier {
        LOSS,
        SMALL_WIN,    // 0.15x - 1.25x bet
        MEDIUM_WIN,   // 1.25x - 4.20x bet
        BIG_WIN,      // 4.00x - 25.0x bet
        FEATURE_WIN,  // 5+ Coins triggers 6 Free Spins Feature
        JACKPOT_WIN   // Wins Grand Jackpot Pool
    }

    public GeneratedSpinOutcome generateOutcome(
            GameConfig config,
            Map<String, SlotSymbol> symbolMap,
            String wildCode,
            String coinCode,
            double betAmount,
            boolean isFreeSpin,
            String booster
    ) {
        double targetProfitPct = config.getTargetProfitMarginPercent();
        double targetRtpRatio = Math.max(0.10, (100.0 - targetProfitPct) / 100.0);

        BigDecimal bet = BigDecimal.valueOf(betAmount);
        BigDecimal projectedBetTotal = BigDecimal.valueOf(config.getTotalBetVolume())
                .add(isFreeSpin ? BigDecimal.ZERO : bet);
        BigDecimal targetTotalPayout = projectedBetTotal.multiply(BigDecimal.valueOf(targetRtpRatio));
        BigDecimal currentBudget = targetTotalPayout.subtract(BigDecimal.valueOf(config.getTotalPayoutVolume()));

        BigDecimal capFromConfig = bet.multiply(BigDecimal.valueOf(config.getMaxWinMultiplierCap()));
        ProfitMode mode = config.getProfitMode() != null ? config.getProfitMode() : ProfitMode.PROFIT_GUARD;

        BigDecimal maxAllowedPayout;
        if (mode == ProfitMode.AGGRESSIVE_PROFIT) {
            maxAllowedPayout = currentBudget.max(BigDecimal.ZERO).min(capFromConfig);
        } else if (mode == ProfitMode.PROFIT_GUARD) {
            BigDecimal launchCushion = config.getTotalSpinsCount() < 20
                    ? bet.multiply(BigDecimal.valueOf(6.0))
                    : bet.multiply(BigDecimal.valueOf(1.5));
            maxAllowedPayout = currentBudget.max(launchCushion).min(capFromConfig);
        } else if (mode == ProfitMode.GENEROUS_PROMO) {
            BigDecimal promoCushion = bet.multiply(BigDecimal.valueOf(25.0));
            maxAllowedPayout = currentBudget.add(promoCushion).min(capFromConfig);
        } else {
            BigDecimal balancedCushion = bet.multiply(BigDecimal.valueOf(12.0));
            maxAllowedPayout = currentBudget.add(balancedCushion).min(capFromConfig);
        }

        double hitFreq = config.getHitFrequencyPercent();
        double featureChance = config.getFeatureTriggerChancePercent();
        double wildMultChance = config.getWildMultiplierChancePercent();
        double jackpotChance = config.getGrandJackpotTriggerChancePercent();

        if (mode == ProfitMode.AGGRESSIVE_PROFIT && currentBudget.compareTo(bet) < 0) {
            hitFreq *= 0.45;
            featureChance *= 0.20;
            jackpotChance = 0.0;
        } else if (mode == ProfitMode.PROFIT_GUARD && currentBudget.compareTo(BigDecimal.ZERO) < 0) {
            hitFreq *= 0.70;
            featureChance *= 0.40;
            jackpotChance = 0.0;
        } else if (mode == ProfitMode.GENEROUS_PROMO) {
            hitFreq = Math.min(65.0, hitFreq * 1.25);
            featureChance = Math.min(20.0, featureChance * 1.5);
        }

        if ("COLOR_BOMB".equals(booster)) {
            hitFreq = Math.min(90.0, hitFreq * 1.8);
            featureChance = Math.min(35.0, featureChance * 3.0);
        } else if ("SUGAR_2X".equals(booster)) {
            hitFreq = Math.min(80.0, hitFreq * 1.4);
        }

        if (isFreeSpin) {
            hitFreq = Math.min(82.0, hitFreq * 1.8);
            featureChance = 0.0; // No re-trigger inside feature for deterministic budget control
        }

        OutcomeTier tier = pickTier(hitFreq, featureChance, jackpotChance, maxAllowedPayout, bet, config);

        // 1. Grand Jackpot Win
        if (tier == OutcomeTier.JACKPOT_WIN) {
            CellData[][] grid = buildWinningGrid(wildCode, coinCode, betAmount, wildMultChance, isFreeSpin, 3.0, 8.0);
            GridEvaluation eval = PaylineDefinitions.evaluate(grid, symbolMap, wildCode, coinCode, betAmount, isFreeSpin);
            double jackpotWin = config.getJackpotPool();
            double total = round2(eval.lineWinAmount() + eval.coinBonusAmount() + jackpotWin);
            return new GeneratedSpinOutcome(
                    toGridCodes(grid), eval.winningLines(), eval.winningCells(),
                    eval.lineWinAmount(), eval.coinBonusAmount(), jackpotWin, total,
                    eval.coinCount(), false, 0
            );
        }

        // 2. Feature Win (5+ Coins -> 6 Free Spins!)
        if (tier == OutcomeTier.FEATURE_WIN) {
            CellData[][] grid = buildFeatureTriggerGrid(wildCode, coinCode, betAmount, wildMultChance);
            GridEvaluation eval = PaylineDefinitions.evaluate(grid, symbolMap, wildCode, coinCode, betAmount, false);
            double total = round2(eval.lineWinAmount() + eval.coinBonusAmount());
            if (BigDecimal.valueOf(total).compareTo(maxAllowedPayout) <= 0 || mode == ProfitMode.GENEROUS_PROMO) {
                return new GeneratedSpinOutcome(
                        toGridCodes(grid), eval.winningLines(), eval.winningCells(),
                        eval.lineWinAmount(), eval.coinBonusAmount(), 0.0, total,
                        eval.coinCount(), true, 6
                );
            }
            tier = OutcomeTier.SMALL_WIN;
        }

        // 3. Regular Win or Loss
        CellData[][] bestGrid = null;
        GridEvaluation bestEval = null;

        if (tier == OutcomeTier.LOSS) {
            bestGrid = buildLosingGrid(wildCode, coinCode, symbolMap, betAmount, wildMultChance);
            bestEval = PaylineDefinitions.evaluate(bestGrid, symbolMap, wildCode, coinCode, betAmount, isFreeSpin);
        } else {
            double minMult = switch (tier) {
                case SMALL_WIN -> 0.15;
                case MEDIUM_WIN -> 1.25;
                case BIG_WIN -> 4.0;
                default -> 0.15;
            };
            double maxMult = switch (tier) {
                case SMALL_WIN -> 1.25;
                case MEDIUM_WIN -> 4.20;
                case BIG_WIN -> Math.min(25.0, config.getMaxWinMultiplierCap());
                default -> 1.25;
            };

            for (int attempt = 0; attempt < 25; attempt++) {
                CellData[][] candidate = buildWinningGrid(wildCode, coinCode, betAmount, wildMultChance, isFreeSpin, minMult, maxMult);
                GridEvaluation eval = PaylineDefinitions.evaluate(candidate, symbolMap, wildCode, coinCode, betAmount, isFreeSpin);
                double total = round2(eval.lineWinAmount() + eval.coinBonusAmount());
                if (total > 0 && BigDecimal.valueOf(total).compareTo(maxAllowedPayout) <= 0 && !eval.triggeredFeature()) {
                    bestGrid = candidate;
                    bestEval = eval;
                    break;
                }
            }

            if (bestGrid == null) {
                bestGrid = buildLosingGrid(wildCode, coinCode, symbolMap, betAmount, wildMultChance);
                bestEval = PaylineDefinitions.evaluate(bestGrid, symbolMap, wildCode, coinCode, betAmount, isFreeSpin);
            }
        }

        double boosterMult = "SUGAR_2X".equals(booster) ? 2.0 : 1.0;
        double lineWin = round2(bestEval.lineWinAmount() * boosterMult);
        double coinBonus = round2(bestEval.coinBonusAmount() * boosterMult);
        double totalPayout = round2(lineWin + coinBonus);

        // Scale individual winning line payouts if SUGAR_2X doubled them
        List<SpinRecord.WinningLine> lines = bestEval.winningLines();
        if (boosterMult > 1.0) {
            for (SpinRecord.WinningLine wl : lines) {
                wl.setPayout(round2(wl.getPayout() * boosterMult));
            }
        }

        return new GeneratedSpinOutcome(
                toGridCodes(bestGrid),
                lines,
                bestEval.winningCells(),
                lineWin,
                coinBonus,
                0.0,
                totalPayout,
                bestEval.coinCount(),
                bestEval.triggeredFeature(),
                bestEval.triggeredFeature() ? 6 : 0
        );
    }

    private OutcomeTier pickTier(double hitFreq, double featureChance, double jackpotChance,
                                 BigDecimal maxAllowedPayout, BigDecimal bet, GameConfig config) {
        if (maxAllowedPayout.compareTo(bet.multiply(new BigDecimal("0.20"))) < 0) {
            return OutcomeTier.LOSS;
        }

        double netHouseProfit = config.getTotalBetVolume() - config.getTotalPayoutVolume();
        if (jackpotChance > 0 && netHouseProfit > config.getJackpotPool()) {
            if (random.nextDouble() * 100.0 < jackpotChance) {
                return OutcomeTier.JACKPOT_WIN;
            }
        }

        double roll = random.nextDouble() * 100.0;
        if (featureChance > 0 && roll < featureChance && maxAllowedPayout.compareTo(bet.multiply(BigDecimal.valueOf(2.5))) >= 0) {
            return OutcomeTier.FEATURE_WIN;
        }

        double winRoll = random.nextDouble() * 100.0;
        if (winRoll >= hitFreq) {
            return OutcomeTier.LOSS;
        }

        double sub = random.nextDouble() * 100.0;
        if (sub < 68.0 || maxAllowedPayout.compareTo(bet.multiply(BigDecimal.valueOf(1.3))) < 0) {
            return OutcomeTier.SMALL_WIN;
        } else if (sub < 92.0 || maxAllowedPayout.compareTo(bet.multiply(BigDecimal.valueOf(4.2))) < 0) {
            return OutcomeTier.MEDIUM_WIN;
        } else {
            return OutcomeTier.BIG_WIN;
        }
    }

    private CellData[][] buildLosingGrid(String wildCode, String coinCode, Map<String, SlotSymbol> symbolMap,
                                         double betAmount, double wildMultChance) {
        for (int attempt = 0; attempt < 30; attempt++) {
            CellData[][] grid = new CellData[PaylineDefinitions.ROWS][PaylineDefinitions.COLS];
            for (int col = 0; col < PaylineDefinitions.COLS; col++) {
                for (int row = 0; row < PaylineDefinitions.ROWS; row++) {
                    String sym = randomSymbol(wildCode, coinCode, col != 0 && random.nextDouble() < 0.08, false);
                    grid[row][col] = createCell(sym, wildCode, coinCode, betAmount, wildMultChance);
                }
            }
            GridEvaluation eval = PaylineDefinitions.evaluate(grid, symbolMap, wildCode, coinCode, betAmount, false);
            if (eval.lineWinAmount() == 0.0 && !eval.triggeredFeature() && eval.coinBonusAmount() == 0.0) {
                return grid;
            }
        }
        // Guaranteed zero-win fallback (col 0 and col 1 strictly disjoint)
        CellData[][] safe = new CellData[PaylineDefinitions.ROWS][PaylineDefinitions.COLS];
        String[] col0 = {"STRAWBERRY_HEART", "GRAPE_BEAR", "JACKPOT_GOLD_BONBON"};
        String[] col1 = {"BLUEBERRY_ORB", "APPLE_RING", "ORANGE_STAR"};
        for (int row = 0; row < PaylineDefinitions.ROWS; row++) {
            safe[row][0] = createCell(col0[row], wildCode, coinCode, betAmount, wildMultChance);
            safe[row][1] = createCell(col1[row], wildCode, coinCode, betAmount, wildMultChance);
            for (int col = 2; col < PaylineDefinitions.COLS; col++) {
                safe[row][col] = createCell(REGULAR_LOW[(col + row) % REGULAR_LOW.length], wildCode, coinCode, betAmount, wildMultChance);
            }
        }
        return safe;
    }

    private CellData[][] buildWinningGrid(String wildCode, String coinCode, double betAmount, double wildMultChance,
                                          boolean isFreeSpin, double minMult, double maxMult) {
        CellData[][] grid = new CellData[PaylineDefinitions.ROWS][PaylineDefinitions.COLS];
        for (int col = 0; col < PaylineDefinitions.COLS; col++) {
            for (int row = 0; row < PaylineDefinitions.ROWS; row++) {
                boolean allowWild = col >= 1 && random.nextDouble() < (isFreeSpin ? 0.18 : 0.10);
                boolean allowCoin = random.nextDouble() < (isFreeSpin ? 0.16 : 0.08);
                grid[row][col] = createCell(randomSymbol(wildCode, coinCode, allowWild, allowCoin), wildCode, coinCode, betAmount, wildMultChance);
            }
        }

        int linesToPlant = maxMult >= 4.0 ? 2 + random.nextInt(2) : (maxMult >= 1.25 ? 1 + random.nextInt(2) : 1);
        String chosenSym = maxMult >= 4.0
                ? REGULAR_HIGH[random.nextInt(Math.min(3, REGULAR_HIGH.length))]
                : (maxMult >= 1.25 ? REGULAR_HIGH[random.nextInt(REGULAR_HIGH.length)] : REGULAR_LOW[random.nextInt(REGULAR_LOW.length)]);

        int matchLen = maxMult >= 4.0 ? (random.nextDouble() < 0.45 ? 5 : 4) : (maxMult >= 1.25 ? 4 : 3);

        for (int i = 0; i < linesToPlant; i++) {
            List<Integer> lineRows = PaylineDefinitions.PAYLINES.get(random.nextInt(20));
            for (int col = 0; col < matchLen; col++) {
                boolean useWild = col > 0 && random.nextDouble() < (isFreeSpin ? 0.35 : 0.22);
                grid[lineRows.get(col)][col] = createCell(useWild ? wildCode : chosenSym, wildCode, coinCode, betAmount, wildMultChance);
            }
        }

        // Keep coins capped under 5 unless explicitly feature tier
        int coinCount = 0;
        for (int row = 0; row < PaylineDefinitions.ROWS; row++) {
            for (int col = 0; col < PaylineDefinitions.COLS; col++) {
                if (coinCode.equals(grid[row][col].symbolCode())) {
                    coinCount++;
                    if (coinCount >= 5) {
                        grid[row][col] = createCell(REGULAR_LOW[random.nextInt(REGULAR_LOW.length)], wildCode, coinCode, betAmount, wildMultChance);
                    }
                }
            }
        }
        return grid;
    }

    private CellData[][] buildFeatureTriggerGrid(String wildCode, String coinCode, double betAmount, double wildMultChance) {
        CellData[][] grid = new CellData[PaylineDefinitions.ROWS][PaylineDefinitions.COLS];
        for (int col = 0; col < PaylineDefinitions.COLS; col++) {
            for (int row = 0; row < PaylineDefinitions.ROWS; row++) {
                String sym = randomSymbol(wildCode, coinCode, col >= 1 && random.nextDouble() < 0.14, false);
                grid[row][col] = createCell(sym, wildCode, coinCode, betAmount, wildMultChance);
            }
        }
        List<int[]> coords = new ArrayList<>();
        for (int row = 0; row < PaylineDefinitions.ROWS; row++) {
            for (int col = 0; col < PaylineDefinitions.COLS; col++) {
                coords.add(new int[]{row, col});
            }
        }
        Collections.shuffle(coords, random);
        int coins = 5 + random.nextInt(2);
        for (int i = 0; i < coins; i++) {
            int[] c = coords.get(i);
            grid[c[0]][c[1]] = createCell(coinCode, wildCode, coinCode, betAmount, wildMultChance);
        }
        return grid;
    }

    private String randomSymbol(String wildCode, String coinCode, boolean allowWild, boolean allowCoin) {
        if (allowCoin && random.nextDouble() < 0.45) {
            return coinCode;
        }
        if (allowWild && random.nextDouble() < 0.40) {
            return wildCode;
        }
        if (random.nextDouble() < 0.36) {
            return REGULAR_HIGH[random.nextInt(REGULAR_HIGH.length)];
        }
        return REGULAR_LOW[random.nextInt(REGULAR_LOW.length)];
    }

    private CellData createCell(String sym, String wildCode, String coinCode, double betAmount, double wildMultChance) {
        if (wildCode.equals(sym)) {
            int mult = (random.nextDouble() * 100.0 < wildMultChance) ? 2 : 1;
            return new CellData(sym, mult, 0.0, 1);
        }
        if (coinCode.equals(sym)) {
            double factor = COIN_BET_FACTORS[random.nextInt(COIN_BET_FACTORS.length)];
            double coinVal = BigDecimal.valueOf(betAmount).multiply(BigDecimal.valueOf(factor))
                    .setScale(2, RoundingMode.HALF_UP).doubleValue();
            int mult = (random.nextDouble() * 100.0 < wildMultChance * 0.8) ? 2 : 1;
            return new CellData(sym, 1, coinVal, mult);
        }
        return new CellData(sym, 1, 0.0, 1);
    }

    private List<List<String>> toGridCodes(CellData[][] grid) {
        List<List<String>> list = new ArrayList<>(PaylineDefinitions.ROWS);
        for (int r = 0; r < PaylineDefinitions.ROWS; r++) {
            List<String> row = new ArrayList<>(PaylineDefinitions.COLS);
            for (int c = 0; c < PaylineDefinitions.COLS; c++) {
                row.add(grid[r][c].symbolCode());
            }
            list.add(row);
        }
        return list;
    }

    private static double round2(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
