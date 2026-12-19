package com.sugarrush.slot.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "spin_records")
public class SpinRecord {

    @Id
    private String id;

    @Indexed
    private String userId;

    private String username;
    private double betAmount;
    private double totalWin;
    private double netProfit;
    private boolean freeSpinUsed;
    private String boosterUsed = "NONE"; // NONE, COLOR_BOMB, SUGAR_2X
    private List<CascadeStep> cascades = new ArrayList<>();
    private int scatterCount;
    private int triggeredFreeSpins;
    private boolean triggeredJackpot;
    private double jackpotWonAmount;
    private int bonusPicksEarned;
    private long xpGained;
    private double balanceAfter;

    @Indexed
    private Instant createdAt;

    public SpinRecord() {
    }

    public static class CellPos {
        private int row;
        private int col;

        public CellPos() {
        }

        public CellPos(int row, int col) {
            this.row = row;
            this.col = col;
        }

        public int getRow() {
            return row;
        }

        public void setRow(int row) {
            this.row = row;
        }

        public int getCol() {
            return col;
        }

        public void setCol(int col) {
            this.col = col;
        }
    }

    public static class WinningLine {
        private int paylineIndex;
        private String symbolCode;
        private int matchCount;
        private double payout;
        private List<CellPos> cells = new ArrayList<>();

        public WinningLine() {
        }

        public int getPaylineIndex() {
            return paylineIndex;
        }

        public void setPaylineIndex(int paylineIndex) {
            this.paylineIndex = paylineIndex;
        }

        public String getSymbolCode() {
            return symbolCode;
        }

        public void setSymbolCode(String symbolCode) {
            this.symbolCode = symbolCode;
        }

        public int getMatchCount() {
            return matchCount;
        }

        public void setMatchCount(int matchCount) {
            this.matchCount = matchCount;
        }

        public double getPayout() {
            return payout;
        }

        public void setPayout(double payout) {
            this.payout = payout;
        }

        public List<CellPos> getCells() {
            return cells;
        }

        public void setCells(List<CellPos> cells) {
            this.cells = cells;
        }
    }

    public static class CascadeStep {
        private int stepIndex;
        private List<List<String>> grid = new ArrayList<>();
        private List<WinningLine> winningLines = new ArrayList<>();
        private List<CellPos> winningCells = new ArrayList<>();
        private double stepBaseWin;
        private double multiplier;
        private double stepWin;
        private String callout;

        public CascadeStep() {
        }

        public int getStepIndex() {
            return stepIndex;
        }

        public void setStepIndex(int stepIndex) {
            this.stepIndex = stepIndex;
        }

        public List<List<String>> getGrid() {
            return grid;
        }

        public void setGrid(List<List<String>> grid) {
            this.grid = grid;
        }

        public List<WinningLine> getWinningLines() {
            return winningLines;
        }

        public void setWinningLines(List<WinningLine> winningLines) {
            this.winningLines = winningLines;
        }

        public List<CellPos> getWinningCells() {
            return winningCells;
        }

        public void setWinningCells(List<CellPos> winningCells) {
            this.winningCells = winningCells;
        }

        public double getStepBaseWin() {
            return stepBaseWin;
        }

        public void setStepBaseWin(double stepBaseWin) {
            this.stepBaseWin = stepBaseWin;
        }

        public double getMultiplier() {
            return multiplier;
        }

        public void setMultiplier(double multiplier) {
            this.multiplier = multiplier;
        }

        public double getStepWin() {
            return stepWin;
        }

        public void setStepWin(double stepWin) {
            this.stepWin = stepWin;
        }

        public String getCallout() {
            return callout;
        }

        public void setCallout(String callout) {
            this.callout = callout;
        }
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public double getBetAmount() {
        return betAmount;
    }

    public void setBetAmount(double betAmount) {
        this.betAmount = betAmount;
    }

    public double getTotalWin() {
        return totalWin;
    }

    public void setTotalWin(double totalWin) {
        this.totalWin = totalWin;
    }

    public double getNetProfit() {
        return netProfit;
    }

    public void setNetProfit(double netProfit) {
        this.netProfit = netProfit;
    }

    public boolean isFreeSpinUsed() {
        return freeSpinUsed;
    }

    public void setFreeSpinUsed(boolean freeSpinUsed) {
        this.freeSpinUsed = freeSpinUsed;
    }

    public String getBoosterUsed() {
        return boosterUsed;
    }

    public void setBoosterUsed(String boosterUsed) {
        this.boosterUsed = boosterUsed;
    }

    public List<CascadeStep> getCascades() {
        return cascades;
    }

    public void setCascades(List<CascadeStep> cascades) {
        this.cascades = cascades;
    }

    public int getScatterCount() {
        return scatterCount;
    }

    public void setScatterCount(int scatterCount) {
        this.scatterCount = scatterCount;
    }

    public int getTriggeredFreeSpins() {
        return triggeredFreeSpins;
    }

    public void setTriggeredFreeSpins(int triggeredFreeSpins) {
        this.triggeredFreeSpins = triggeredFreeSpins;
    }

    public boolean isTriggeredJackpot() {
        return triggeredJackpot;
    }

    public void setTriggeredJackpot(boolean triggeredJackpot) {
        this.triggeredJackpot = triggeredJackpot;
    }

    public double getJackpotWonAmount() {
        return jackpotWonAmount;
    }

    public void setJackpotWonAmount(double jackpotWonAmount) {
        this.jackpotWonAmount = jackpotWonAmount;
    }

    public int getBonusPicksEarned() {
        return bonusPicksEarned;
    }

    public void setBonusPicksEarned(int bonusPicksEarned) {
        this.bonusPicksEarned = bonusPicksEarned;
    }

    public long getXpGained() {
        return xpGained;
    }

    public void setXpGained(long xpGained) {
        this.xpGained = xpGained;
    }

    public double getBalanceAfter() {
        return balanceAfter;
    }

    public void setBalanceAfter(double balanceAfter) {
        this.balanceAfter = balanceAfter;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
