package com.sugarrush.slot.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "slot_symbols")
public class SlotSymbol {

    @Id
    private String id;

    @Indexed(unique = true)
    private String code;

    private String name;
    private String description;
    private String colorHex;
    private String accentHex;
    private String tier; // LOW, MEDIUM, HIGH, SPECIAL
    private int weight;
    private double payout3;
    private double payout4;
    private double payout5;
    private boolean wild;
    private boolean scatter;
    private boolean jackpot;
    private boolean active = true;
    private int sortOrder;

    public SlotSymbol() {
    }

    public SlotSymbol(String code, String name, String description, String colorHex, String accentHex,
                      String tier, int weight, double payout3, double payout4, double payout5,
                      boolean wild, boolean scatter, boolean jackpot, boolean active, int sortOrder) {
        this.code = code;
        this.name = name;
        this.description = description;
        this.colorHex = colorHex;
        this.accentHex = accentHex;
        this.tier = tier;
        this.weight = weight;
        this.payout3 = payout3;
        this.payout4 = payout4;
        this.payout5 = payout5;
        this.wild = wild;
        this.scatter = scatter;
        this.jackpot = jackpot;
        this.active = active;
        this.sortOrder = sortOrder;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getColorHex() {
        return colorHex;
    }

    public void setColorHex(String colorHex) {
        this.colorHex = colorHex;
    }

    public String getAccentHex() {
        return accentHex;
    }

    public void setAccentHex(String accentHex) {
        this.accentHex = accentHex;
    }

    public String getTier() {
        return tier;
    }

    public void setTier(String tier) {
        this.tier = tier;
    }

    public int getWeight() {
        return weight;
    }

    public void setWeight(int weight) {
        this.weight = weight;
    }

    public double getPayout3() {
        return payout3;
    }

    public void setPayout3(double payout3) {
        this.payout3 = payout3;
    }

    public double getPayout4() {
        return payout4;
    }

    public void setPayout4(double payout4) {
        this.payout4 = payout4;
    }

    public double getPayout5() {
        return payout5;
    }

    public void setPayout5(double payout5) {
        this.payout5 = payout5;
    }

    public boolean isWild() {
        return wild;
    }

    public void setWild(boolean wild) {
        this.wild = wild;
    }

    public boolean isScatter() {
        return scatter;
    }

    public void setScatter(boolean scatter) {
        this.scatter = scatter;
    }

    public boolean isJackpot() {
        return jackpot;
    }

    public void setJackpot(boolean jackpot) {
        this.jackpot = jackpot;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
