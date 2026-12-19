package com.sugarrush.slot.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "transactions")
public class TransactionRecord {

    @Id
    private String id;

    @Indexed
    private String userId;

    private String username;
    private String type; // SIGNUP_BONUS, SPIN_BET, SPIN_WIN, DAILY_BONUS, JACKPOT_WIN, BONUS_PICK, LEVEL_UP_BONUS, ADMIN_CREDIT, ADMIN_DEBIT
    private double amount;
    private double balanceAfter;
    private String description;

    @Indexed
    private Instant createdAt;

    public TransactionRecord() {
    }

    public TransactionRecord(String userId, String username, String type, double amount, double balanceAfter, String description) {
        this.userId = userId;
        this.username = username;
        this.type = type;
        this.amount = amount;
        this.balanceAfter = balanceAfter;
        this.description = description;
        this.createdAt = Instant.now();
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

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public double getAmount() {
        return amount;
    }

    public void setAmount(double amount) {
        this.amount = amount;
    }

    public double getBalanceAfter() {
        return balanceAfter;
    }

    public void setBalanceAfter(double balanceAfter) {
        this.balanceAfter = balanceAfter;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
