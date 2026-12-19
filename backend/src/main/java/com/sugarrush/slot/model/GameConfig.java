package com.sugarrush.slot.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;

@Document(collection = "game_config")
public class GameConfig {

    public static final String DEFAULT_ID = "default";

    @Id
    private String id = DEFAULT_ID;

    private double rtpTargetPercent = 85.0;
    private double minBet = 10.0;
    private double maxBet = 5000.0;
    private List<Double> betSteps = List.of(10.0, 25.0, 50.0, 100.0, 250.0, 500.0, 1000.0, 2500.0, 5000.0);
    private boolean cascadeEnabled = false;
    private List<Double> cascadeMultipliers = List.of(1.0, 2.0, 3.0, 5.0, 8.0, 10.0);
    private double jackpotPool = 25000.0;
    private double jackpotSeedAmount = 25000.0;
    private double jackpotContributionRate = 0.02;
    private int freeSpinsFor3Scatter = 0;
    private int freeSpinsFor4Scatter = 0;
    private int freeSpinsFor5Scatter = 6;
    private ProfitMode profitMode = ProfitMode.PROFIT_GUARD;
    private double targetProfitMarginPercent = 15.0;
    private double hitFrequencyPercent = 35.0;
    private double featureTriggerChancePercent = 6.0;
    private double wildMultiplierChancePercent = 22.0;
    private double maxWinMultiplierCap = 250.0;
    private double grandJackpotTriggerChancePercent = 0.05;
    private double totalBetVolume = 0.0;
    private double totalPayoutVolume = 0.0;
    private long totalSpinsCount = 0L;
    private long totalWinsCount = 0L;
    private double dailyBonusCoins = 1000.0;
    private boolean maintenanceMode = false;
    private String announcementBanner = "Welcome to Sugar Rush 3D! Match 3+ Candies to trigger Sweet Cascades & Jackpots!";
    private Instant updatedAt = Instant.now();

    public GameConfig() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public double getRtpTargetPercent() {
        return rtpTargetPercent;
    }

    public void setRtpTargetPercent(double rtpTargetPercent) {
        this.rtpTargetPercent = rtpTargetPercent;
    }

    public double getMinBet() {
        return minBet;
    }

    public void setMinBet(double minBet) {
        this.minBet = minBet;
    }

    public double getMaxBet() {
        return maxBet;
    }

    public void setMaxBet(double maxBet) {
        this.maxBet = maxBet;
    }

    public List<Double> getBetSteps() {
        return betSteps;
    }

    public void setBetSteps(List<Double> betSteps) {
        this.betSteps = betSteps;
    }

    public boolean isCascadeEnabled() {
        return cascadeEnabled;
    }

    public void setCascadeEnabled(boolean cascadeEnabled) {
        this.cascadeEnabled = cascadeEnabled;
    }

    public List<Double> getCascadeMultipliers() {
        return cascadeMultipliers;
    }

    public void setCascadeMultipliers(List<Double> cascadeMultipliers) {
        this.cascadeMultipliers = cascadeMultipliers;
    }

    public double getJackpotPool() {
        return jackpotPool;
    }

    public void setJackpotPool(double jackpotPool) {
        this.jackpotPool = jackpotPool;
    }

    public double getJackpotSeedAmount() {
        return jackpotSeedAmount;
    }

    public void setJackpotSeedAmount(double jackpotSeedAmount) {
        this.jackpotSeedAmount = jackpotSeedAmount;
    }

    public double getJackpotContributionRate() {
        return jackpotContributionRate;
    }

    public void setJackpotContributionRate(double jackpotContributionRate) {
        this.jackpotContributionRate = jackpotContributionRate;
    }

    public int getFreeSpinsFor3Scatter() {
        return freeSpinsFor3Scatter;
    }

    public void setFreeSpinsFor3Scatter(int freeSpinsFor3Scatter) {
        this.freeSpinsFor3Scatter = freeSpinsFor3Scatter;
    }

    public int getFreeSpinsFor4Scatter() {
        return freeSpinsFor4Scatter;
    }

    public void setFreeSpinsFor4Scatter(int freeSpinsFor4Scatter) {
        this.freeSpinsFor4Scatter = freeSpinsFor4Scatter;
    }

    public int getFreeSpinsFor5Scatter() {
        return freeSpinsFor5Scatter;
    }

    public void setFreeSpinsFor5Scatter(int freeSpinsFor5Scatter) {
        this.freeSpinsFor5Scatter = freeSpinsFor5Scatter;
    }

    public ProfitMode getProfitMode() {
        return profitMode == null ? ProfitMode.PROFIT_GUARD : profitMode;
    }

    public void setProfitMode(ProfitMode profitMode) {
        this.profitMode = profitMode;
    }

    public double getTargetProfitMarginPercent() {
        return targetProfitMarginPercent;
    }

    public void setTargetProfitMarginPercent(double targetProfitMarginPercent) {
        this.targetProfitMarginPercent = targetProfitMarginPercent;
    }

    public double getHitFrequencyPercent() {
        return hitFrequencyPercent;
    }

    public void setHitFrequencyPercent(double hitFrequencyPercent) {
        this.hitFrequencyPercent = hitFrequencyPercent;
    }

    public double getFeatureTriggerChancePercent() {
        return featureTriggerChancePercent;
    }

    public void setFeatureTriggerChancePercent(double featureTriggerChancePercent) {
        this.featureTriggerChancePercent = featureTriggerChancePercent;
    }

    public double getWildMultiplierChancePercent() {
        return wildMultiplierChancePercent;
    }

    public void setWildMultiplierChancePercent(double wildMultiplierChancePercent) {
        this.wildMultiplierChancePercent = wildMultiplierChancePercent;
    }

    public double getMaxWinMultiplierCap() {
        return maxWinMultiplierCap;
    }

    public void setMaxWinMultiplierCap(double maxWinMultiplierCap) {
        this.maxWinMultiplierCap = maxWinMultiplierCap;
    }

    public double getGrandJackpotTriggerChancePercent() {
        return grandJackpotTriggerChancePercent;
    }

    public void setGrandJackpotTriggerChancePercent(double grandJackpotTriggerChancePercent) {
        this.grandJackpotTriggerChancePercent = grandJackpotTriggerChancePercent;
    }

    public double getTotalBetVolume() {
        return totalBetVolume;
    }

    public void setTotalBetVolume(double totalBetVolume) {
        this.totalBetVolume = totalBetVolume;
    }

    public double getTotalPayoutVolume() {
        return totalPayoutVolume;
    }

    public void setTotalPayoutVolume(double totalPayoutVolume) {
        this.totalPayoutVolume = totalPayoutVolume;
    }

    public long getTotalSpinsCount() {
        return totalSpinsCount;
    }

    public void setTotalSpinsCount(long totalSpinsCount) {
        this.totalSpinsCount = totalSpinsCount;
    }

    public long getTotalWinsCount() {
        return totalWinsCount;
    }

    public void setTotalWinsCount(long totalWinsCount) {
        this.totalWinsCount = totalWinsCount;
    }

    public double getDailyBonusCoins() {
        return dailyBonusCoins;
    }

    public void setDailyBonusCoins(double dailyBonusCoins) {
        this.dailyBonusCoins = dailyBonusCoins;
    }

    public boolean isMaintenanceMode() {
        return maintenanceMode;
    }

    public void setMaintenanceMode(boolean maintenanceMode) {
        this.maintenanceMode = maintenanceMode;
    }

    public String getAnnouncementBanner() {
        return announcementBanner;
    }

    public void setAnnouncementBanner(String announcementBanner) {
        this.announcementBanner = announcementBanner;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
