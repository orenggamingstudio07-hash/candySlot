package com.sugarrush.slot.engine;

import com.sugarrush.slot.model.SlotSymbol;
import com.sugarrush.slot.model.SpinRecord;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * Defines all 50 paylines on a 5x3 slot matrix (col 0..4, row 0..2)
 * and evaluates left-to-right line wins with Wild & x2 multipliers + Cash-on-Reels Coins.
 */
public final class PaylineDefinitions {

    public static final int ROWS = 3;
    public static final int COLS = 5;

    private PaylineDefinitions() {}

    // All 50 unique 5-reel paylines (each list holds row index 0..2 for columns 0..4)
    public static final List<List<Integer>> PAYLINES = List.of(
            List.of(1, 1, 1, 1, 1), // 1: Middle straight
            List.of(0, 0, 0, 0, 0), // 2: Top straight
            List.of(2, 2, 2, 2, 2), // 3: Bottom straight
            List.of(0, 1, 2, 1, 0), // 4: V-shape
            List.of(2, 1, 0, 1, 2), // 5: Inverted V
            List.of(0, 0, 1, 2, 2), // 6: Step down
            List.of(2, 2, 1, 0, 0), // 7: Step up
            List.of(1, 0, 0, 0, 1), // 8: Top arch
            List.of(1, 2, 2, 2, 1), // 9: Bottom arch
            List.of(0, 1, 1, 1, 0), // 10: Shallow V
            List.of(2, 1, 1, 1, 2), // 11: Shallow dome
            List.of(1, 0, 1, 2, 1), // 12: Wave up-down
            List.of(1, 2, 1, 0, 1), // 13: Wave down-up
            List.of(0, 1, 0, 1, 0), // 14: Zigzag top
            List.of(2, 1, 2, 1, 2), // 15: Zigzag bottom
            List.of(1, 1, 0, 1, 1), // 16: Center peak
            List.of(1, 1, 2, 1, 1), // 17: Center dip
            List.of(0, 2, 0, 2, 0), // 18: Deep zigzag A
            List.of(2, 0, 2, 0, 2), // 19: Deep zigzag B
            List.of(0, 0, 2, 0, 0), // 20: Top drop
            List.of(2, 2, 0, 2, 2), // 21: Bottom spike
            List.of(0, 2, 2, 2, 0), // 22: Bucket
            List.of(2, 0, 0, 0, 2), // 23: Hat
            List.of(1, 0, 1, 0, 1), // 24: Mid-top saw
            List.of(1, 2, 1, 2, 1), // 25: Mid-bot saw
            List.of(0, 0, 1, 0, 0), // 26: Top notch
            List.of(2, 2, 1, 2, 2), // 27: Bottom notch
            List.of(0, 1, 2, 2, 2), // 28: Slide down
            List.of(2, 1, 0, 0, 0), // 29: Climb up
            List.of(0, 0, 0, 1, 2), // 30: Late drop
            List.of(2, 2, 2, 1, 0), // 31: Late climb
            List.of(1, 0, 2, 0, 1), // 32: Diamond A
            List.of(1, 2, 0, 2, 1), // 33: Diamond B
            List.of(0, 2, 1, 2, 0), // 34: M-shape
            List.of(2, 0, 1, 0, 2), // 35: W-shape
            List.of(1, 1, 0, 0, 1), // 36: Right peak
            List.of(1, 1, 2, 2, 1), // 37: Right dip
            List.of(0, 1, 1, 0, 1), // 38: Step wave A
            List.of(2, 1, 1, 2, 1), // 39: Step wave B
            List.of(1, 0, 0, 1, 2), // 40: Crest drop
            List.of(1, 2, 2, 1, 0), // 41: Trough climb
            List.of(0, 2, 1, 0, 2), // 42: Cross A
            List.of(2, 0, 1, 2, 0), // 43: Cross B
            List.of(0, 1, 0, 2, 1), // 44: Cascade A
            List.of(2, 1, 2, 0, 1), // 45: Cascade B
            List.of(1, 0, 2, 1, 0), // 46: Plunge A
            List.of(1, 2, 0, 1, 2), // 47: Plunge B
            List.of(0, 0, 1, 1, 2), // 48: Gentle descent
            List.of(2, 2, 1, 1, 0), // 49: Gentle ascent
            List.of(1, 2, 0, 1, 1)  // 50: Express special
    );

    public record CellData(
            String symbolCode,
            int wildMultiplier,
            double coinValue,
            int coinMultiplier
    ) {}

    public record GridEvaluation(
            List<SpinRecord.WinningLine> winningLines,
            List<SpinRecord.CellPos> winningCells,
            double lineWinAmount,
            double coinBonusAmount,
            int coinCount,
            boolean triggeredFeature
    ) {}

    public static GridEvaluation evaluate(
            CellData[][] grid,
            Map<String, SlotSymbol> symbolMap,
            String wildCode,
            String coinCode,
            double betAmount,
            boolean isFreeSpin
    ) {
        List<SpinRecord.WinningLine> winningLines = new ArrayList<>();
        Set<String> winCellKeys = new LinkedHashSet<>();
        List<SpinRecord.CellPos> winningCells = new ArrayList<>();
        BigDecimal totalLineWin = BigDecimal.ZERO;
        BigDecimal bet = BigDecimal.valueOf(betAmount);
        double lineDivisor = PAYLINES.size(); // 50

        for (int lineIdx = 0; lineIdx < PAYLINES.size(); lineIdx++) {
            List<Integer> rows = PAYLINES.get(lineIdx);
            String target = null;
            int matchCount = 0;
            int wildMultiplierProduct = 1;
            List<SpinRecord.CellPos> matchedCoords = new ArrayList<>();

            for (int col = 0; col < COLS; col++) {
                int row = rows.get(col);
                CellData cell = grid[row][col];
                String sym = cell.symbolCode();
                if (coinCode.equals(sym)) {
                    break;
                }
                if (wildCode.equals(sym)) {
                    matchCount++;
                    matchedCoords.add(new SpinRecord.CellPos(row, col));
                    if (cell.wildMultiplier() > 1) {
                        wildMultiplierProduct = Math.min(4, wildMultiplierProduct * cell.wildMultiplier());
                    }
                } else {
                    if (target == null) {
                        target = sym;
                        matchCount++;
                        matchedCoords.add(new SpinRecord.CellPos(row, col));
                    } else if (target.equals(sym)) {
                        matchCount++;
                        matchedCoords.add(new SpinRecord.CellPos(row, col));
                    } else {
                        break;
                    }
                }
            }

            if (matchCount >= 3) {
                String paySymbolCode = (target != null) ? target : wildCode;
                SlotSymbol sym = symbolMap.get(paySymbolCode);
                if (sym != null && !sym.isScatter()) {
                    // SlotSymbol stores payout per 1/50 line bet -> totalBetFactor = payout / 50.0
                    double lineMult = switch (matchCount) {
                        case 3 -> sym.getPayout3();
                        case 4 -> sym.getPayout4();
                        default -> sym.getPayout5();
                    };
                    double totalBetFactor = lineMult / lineDivisor;
                    if (totalBetFactor > 0) {
                        BigDecimal payout = bet
                                .multiply(BigDecimal.valueOf(totalBetFactor))
                                .multiply(BigDecimal.valueOf(wildMultiplierProduct))
                                .setScale(2, RoundingMode.HALF_UP);
                        totalLineWin = totalLineWin.add(payout);

                        SpinRecord.WinningLine wl = new SpinRecord.WinningLine();
                        wl.setPaylineIndex(lineIdx);
                        wl.setSymbolCode(paySymbolCode);
                        wl.setMatchCount(matchCount);
                        wl.setPayout(payout.doubleValue());
                        wl.setCells(matchedCoords);
                        winningLines.add(wl);

                        for (SpinRecord.CellPos pos : matchedCoords) {
                            if (winCellKeys.add(pos.getRow() + ":" + pos.getCol())) {
                                winningCells.add(pos);
                            }
                        }
                    }
                }
            }
        }

        // Count Coins (Cash-on-Reels: SCATTER_COLOR_BOMB)
        int coinCount = 0;
        BigDecimal rawCoinTotal = BigDecimal.ZERO;
        List<SpinRecord.CellPos> coinCoords = new ArrayList<>();
        for (int row = 0; row < ROWS; row++) {
            for (int col = 0; col < COLS; col++) {
                CellData cell = grid[row][col];
                if (coinCode.equals(cell.symbolCode())) {
                    coinCount++;
                    coinCoords.add(new SpinRecord.CellPos(row, col));
                    BigDecimal val = BigDecimal.valueOf(cell.coinValue());
                    int mult = Math.max(1, cell.coinMultiplier());
                    rawCoinTotal = rawCoinTotal.add(val.multiply(BigDecimal.valueOf(mult)));
                }
            }
        }

        // Coins pay out when 3+ land on a regular spin, or on ANY coin during Free Spins Feature!
        boolean coinsPay = coinCount >= 3 || (isFreeSpin && coinCount >= 1);
        BigDecimal coinBonus = coinsPay
                ? rawCoinTotal.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        if (coinsPay) {
            for (SpinRecord.CellPos pos : coinCoords) {
                if (winCellKeys.add(pos.getRow() + ":" + pos.getCol())) {
                    winningCells.add(pos);
                }
            }
        }

        // 5+ Coins on base spin triggers 6 Free Spins Feature!
        boolean triggeredFeature = !isFreeSpin && coinCount >= 5;

        return new GridEvaluation(
                winningLines,
                winningCells,
                totalLineWin.doubleValue(),
                coinBonus.doubleValue(),
                coinCount,
                triggeredFeature
        );
    }
}
