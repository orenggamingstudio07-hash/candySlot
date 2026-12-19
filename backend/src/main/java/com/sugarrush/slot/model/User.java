package com.sugarrush.slot.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "users")
public class User {

    @Id
    private String id;

    @Indexed(unique = true)
    private String username;

    @Indexed(unique = true)
    private String email;

    private String passwordHash;
    private String role = "PLAYER"; // PLAYER or ADMIN
    private double balance;
    private double totalWagered;
    private double totalWon;
    private long xp;
    private int level = 1;
    private int sugarCharge; // 0 to 100
    private int freeSpinsRemaining;
    private double freeSpinsBetAmount = 25.0;
    private int bonusPicksAvailable;
    private Instant dailyBonusLastClaimedAt;
    private boolean active = true;
    private Instant createdAt;
    private Instant updatedAt;

    public User() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public double getBalance() {
        return balance;
    }

    public void setBalance(double balance) {
        this.balance = balance;
    }

    public double getTotalWagered() {
        return totalWagered;
    }

    public void setTotalWagered(double totalWagered) {
        this.totalWagered = totalWagered;
    }

    public double getTotalWon() {
        return totalWon;
    }

    public void setTotalWon(double totalWon) {
        this.totalWon = totalWon;
    }

    public long getXp() {
        return xp;
    }

    public void setXp(long xp) {
        this.xp = xp;
    }

    public int getLevel() {
        return level;
    }

    public void setLevel(int level) {
        this.level = level;
    }

    public int getSugarCharge() {
        return sugarCharge;
    }

    public void setSugarCharge(int sugarCharge) {
        this.sugarCharge = sugarCharge;
    }

    public int getFreeSpinsRemaining() {
        return freeSpinsRemaining;
    }

    public void setFreeSpinsRemaining(int freeSpinsRemaining) {
        this.freeSpinsRemaining = freeSpinsRemaining;
    }

    public double getFreeSpinsBetAmount() {
        return freeSpinsBetAmount;
    }

    public void setFreeSpinsBetAmount(double freeSpinsBetAmount) {
        this.freeSpinsBetAmount = freeSpinsBetAmount;
    }

    public int getBonusPicksAvailable() {
        return bonusPicksAvailable;
    }

    public void setBonusPicksAvailable(int bonusPicksAvailable) {
        this.bonusPicksAvailable = bonusPicksAvailable;
    }

    public Instant getDailyBonusLastClaimedAt() {
        return dailyBonusLastClaimedAt;
    }

    public void setDailyBonusLastClaimedAt(Instant dailyBonusLastClaimedAt) {
        this.dailyBonusLastClaimedAt = dailyBonusLastClaimedAt;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
