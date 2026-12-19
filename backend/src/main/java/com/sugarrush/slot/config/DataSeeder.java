package com.sugarrush.slot.config;

import com.sugarrush.slot.model.*;
import com.sugarrush.slot.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final SlotSymbolRepository symbolRepository;
    private final GameConfigRepository configRepository;
    private final TransactionRecordRepository transactionRepository;
    private final PasswordEncoder passwordEncoder;

    private final String adminUsername;
    private final String adminPassword;
    private final String playerUsername;
    private final String playerPassword;
    private final double initialPlayerCoins;

    public DataSeeder(
            UserRepository userRepository,
            SlotSymbolRepository symbolRepository,
            GameConfigRepository configRepository,
            TransactionRecordRepository transactionRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.admin-username:admin}") String adminUsername,
            @Value("${app.seed.admin-password:Admin@123}") String adminPassword,
            @Value("${app.seed.player-username:sugarplayer}") String playerUsername,
            @Value("${app.seed.player-password:Candy@123}") String playerPassword,
            @Value("${app.seed.initial-player-coins:5000}") double initialPlayerCoins
    ) {
        this.userRepository = userRepository;
        this.symbolRepository = symbolRepository;
        this.configRepository = configRepository;
        this.transactionRepository = transactionRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
        this.playerUsername = playerUsername;
        this.playerPassword = playerPassword;
        this.initialPlayerCoins = initialPlayerCoins;
    }

    @Override
    public void run(String... args) {
        seedConfig();
        seedSymbols();
        seedUsers();
    }

    private void seedConfig() {
        GameConfig existing = configRepository.findById(GameConfig.DEFAULT_ID).orElse(null);
        if (existing == null) {
            configRepository.save(new GameConfig());
            return;
        }
        boolean needsMigration = existing.getMaxBet() == 500.0
                || existing.getBetSteps() == null
                || existing.getBetSteps().size() == 6
                || existing.getHitFrequencyPercent() <= 0.0
                || existing.getMaxWinMultiplierCap() <= 0.0;
        if (needsMigration) {
            existing.setMinBet(10.0);
            existing.setMaxBet(5000.0);
            existing.setBetSteps(List.of(10.0, 25.0, 50.0, 100.0, 250.0, 500.0, 1000.0, 2500.0, 5000.0));
            existing.setCascadeEnabled(false);
            existing.setJackpotContributionRate(0.02);
            existing.setRtpTargetPercent(85.0);
            existing.setFreeSpinsFor3Scatter(0);
            existing.setFreeSpinsFor4Scatter(0);
            existing.setFreeSpinsFor5Scatter(6);
            if (existing.getProfitMode() == null) {
                existing.setProfitMode(ProfitMode.PROFIT_GUARD);
            }
            if (existing.getTargetProfitMarginPercent() <= 0.0) {
                existing.setTargetProfitMarginPercent(15.0);
            }
            if (existing.getHitFrequencyPercent() <= 0.0) {
                existing.setHitFrequencyPercent(35.0);
            }
            if (existing.getFeatureTriggerChancePercent() <= 0.0) {
                existing.setFeatureTriggerChancePercent(6.0);
            }
            if (existing.getWildMultiplierChancePercent() <= 0.0) {
                existing.setWildMultiplierChancePercent(22.0);
            }
            if (existing.getMaxWinMultiplierCap() <= 0.0) {
                existing.setMaxWinMultiplierCap(250.0);
            }
            if (existing.getGrandJackpotTriggerChancePercent() <= 0.0) {
                existing.setGrandJackpotTriggerChancePercent(0.05);
            }
            existing.setUpdatedAt(Instant.now());
            configRepository.save(existing);
        }
    }

    private void seedSymbols() {
        List<SlotSymbol> defaults = List.of(
                new SlotSymbol("LEMON_GEM", "Lemon Drop", "Zesty yellow faceted sugar gem", "#FDE047", "#F59E0B",
                        "LOW", 24, 3, 9, 30, false, false, false, true, 1),
                new SlotSymbol("APPLE_RING", "Sour Apple Ring", "Glossy emerald sour candy ring", "#4ADE80", "#16A34A",
                        "LOW", 22, 3, 9, 30, false, false, false, true, 2),
                new SlotSymbol("BLUEBERRY_ORB", "Blueberry Fizz", "Sapphire fizz orb wrapped in sugar", "#38BDF8", "#0284C7",
                        "LOW", 20, 4, 11, 37.5, false, false, false, true, 3),
                new SlotSymbol("ORANGE_STAR", "Orange Marmalade", "Tangerine 5-point sugar star", "#FB923C", "#EA580C",
                        "MEDIUM", 16, 8, 27.5, 90, false, false, false, true, 4),
                new SlotSymbol("GRAPE_BEAR", "Grape Jelly Cube", "Rich amethyst crystal jelly", "#C084FC", "#7E22CE",
                        "MEDIUM", 14, 10, 35, 125, false, false, false, true, 5),
                new SlotSymbol("STRAWBERRY_HEART", "Strawberry Heart", "Signature ruby strawberry jelly heart", "#FB7185", "#E11D48",
                        "HIGH", 10, 12.5, 45, 160, false, false, false, true, 6),
                new SlotSymbol("WILD_PEPPERMINT", "Peppermint Wild", "Swirled mint candy (Wild with optional x2 multiplier up to 4x)", "#FFFFFF", "#EF4444",
                        "SPECIAL", 6, 20, 80, 300, true, false, false, true, 7),
                new SlotSymbol("SCATTER_COLOR_BOMB", "Bonus Coin Bomb", "Cash-on-Reels Coin! 3+ pays Coins (1+ in Free Spins); 5+ triggers 6 Free Spins", "#451A03", "#F472B6",
                        "SPECIAL", 5, 0, 0, 0, false, true, false, true, 8),
                new SlotSymbol("JACKPOT_GOLD_BONBON", "Golden Bonbon", "Crown candy! Highest regular payline symbol & Grand Jackpot icon", "#FACC15", "#B45309",
                        "SPECIAL", 3, 15, 55, 200, false, false, true, true, 9)
        );

        if (symbolRepository.count() == 0) {
            symbolRepository.saveAll(defaults);
            return;
        }

        // Migrate existing symbols from old 15-line defaults if still present
        SlotSymbol oldWild = symbolRepository.findByCode("WILD_PEPPERMINT").orElse(null);
        if (oldWild != null && oldWild.getPayout5() == 650.0) {
            for (SlotSymbol def : defaults) {
                symbolRepository.findByCode(def.getCode()).ifPresent(existing -> {
                    existing.setPayout3(def.getPayout3());
                    existing.setPayout4(def.getPayout4());
                    existing.setPayout5(def.getPayout5());
                    existing.setDescription(def.getDescription());
                    symbolRepository.save(existing);
                });
            }
        }
    }

    private void seedUsers() {
        Instant now = Instant.now();
        if (!userRepository.existsByUsernameIgnoreCase(adminUsername)) {
            User admin = new User();
            admin.setUsername(adminUsername);
            admin.setEmail("admin@sugarrush.local");
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole("ADMIN");
            admin.setBalance(100000);
            admin.setLevel(99);
            admin.setActive(true);
            admin.setCreatedAt(now);
            admin.setUpdatedAt(now);
            userRepository.save(admin);
        }

        if (!userRepository.existsByUsernameIgnoreCase(playerUsername)) {
            User player = new User();
            player.setUsername(playerUsername);
            player.setEmail("sugarplayer@sugarrush.local");
            player.setPasswordHash(passwordEncoder.encode(playerPassword));
            player.setRole("PLAYER");
            player.setBalance(initialPlayerCoins);
            player.setTotalWagered(1250);
            player.setTotalWon(1480);
            player.setLevel(3);
            player.setXp(140);
            player.setSugarCharge(75);
            player.setFreeSpinsRemaining(5);
            player.setBonusPicksAvailable(2);
            player.setActive(true);
            player.setCreatedAt(now);
            player.setUpdatedAt(now);
            player = userRepository.save(player);

            transactionRepository.save(new TransactionRecord(
                    player.getId(),
                    player.getUsername(),
                    "SIGNUP_BONUS",
                    initialPlayerCoins,
                    player.getBalance(),
                    "Demo Sugar Player Welcome Chest"
            ));
        }

        // Seed sample leaderboard champions if fewer than 3 players exist
        if (userRepository.countByRole("PLAYER") < 4) {
            List<Object[]> champs = List.of(
                    new Object[]{"TiffiQueen", "tiffi@sugarrush.local", 18450.0, 9200.0, 12, 85},
                    new Object[]{"ToffeeKing", "toffee@sugarrush.local", 14200.0, 6800.0, 9, 40},
                    new Object[]{"JellyCrush", "jelly@sugarrush.local", 9650.0, 4100.0, 6, 95}
            );
            for (Object[] c : champs) {
                String uname = (String) c[0];
                if (!userRepository.existsByUsernameIgnoreCase(uname)) {
                    User u = new User();
                    u.setUsername(uname);
                    u.setEmail((String) c[1]);
                    u.setPasswordHash(passwordEncoder.encode("Candy@123"));
                    u.setRole("PLAYER");
                    u.setBalance(7500);
                    u.setTotalWon((Double) c[2]);
                    u.setTotalWagered((Double) c[3]);
                    u.setLevel((Integer) c[4]);
                    u.setXp(120);
                    u.setSugarCharge((Integer) c[5]);
                    u.setActive(true);
                    u.setCreatedAt(now);
                    u.setUpdatedAt(now);
                    userRepository.save(u);
                }
            }
        }
    }
}
