package com.sugarrush.slot.service;

import com.sugarrush.slot.dto.AuthDtos;
import com.sugarrush.slot.exception.GlobalExceptionHandler.ApiException;
import com.sugarrush.slot.model.TransactionRecord;
import com.sugarrush.slot.model.User;
import com.sugarrush.slot.repository.TransactionRecordRepository;
import com.sugarrush.slot.repository.UserRepository;
import com.sugarrush.slot.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class AuthService {

    private static final Duration DAILY_BONUS_COOLDOWN = Duration.ofHours(24);

    private final UserRepository userRepository;
    private final TransactionRecordRepository transactionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final double initialPlayerCoins;

    public AuthService(
            UserRepository userRepository,
            TransactionRecordRepository transactionRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            @Value("${app.seed.initial-player-coins:5000}") double initialPlayerCoins
    ) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.initialPlayerCoins = initialPlayerCoins;
    }

    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        String username = request.username().trim();
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ApiException(HttpStatus.CONFLICT, "Username is already taken");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }

        Instant now = Instant.now();
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole("PLAYER");
        user.setBalance(initialPlayerCoins);
        user.setLevel(1);
        user.setXp(0);
        user.setSugarCharge(40);
        user.setFreeSpinsRemaining(3); // Welcome free spins!
        user.setBonusPicksAvailable(1); // Welcome bonus chest pick!
        user.setActive(true);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        user = userRepository.save(user);

        transactionRepository.save(new TransactionRecord(
                user.getId(),
                user.getUsername(),
                "SIGNUP_BONUS",
                initialPlayerCoins,
                user.getBalance(),
                "Welcome Sugar Rush 3D Signup Bonus + 3 Free Spins!"
        ));

        String token = jwtService.generateToken(user.getId(), user.getUsername(), user.getRole());
        return new AuthDtos.AuthResponse(token, toProfile(user));
    }

    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        User user = userRepository.findByUsernameIgnoreCase(request.username().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Account is suspended. Contact an administrator.");
        }

        String token = jwtService.generateToken(user.getId(), user.getUsername(), user.getRole());
        return new AuthDtos.AuthResponse(token, toProfile(user));
    }

    public AuthDtos.UserProfileResponse getProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        return toProfile(user);
    }

    public AuthDtos.UserProfileResponse toProfile(User user) {
        Instant lastClaim = user.getDailyBonusLastClaimedAt();
        Instant now = Instant.now();
        boolean dailyAvailable = lastClaim == null || !lastClaim.plus(DAILY_BONUS_COOLDOWN).isAfter(now);
        Instant nextDailyAt = lastClaim == null ? now : lastClaim.plus(DAILY_BONUS_COOLDOWN);
        long xpForNext = (long) user.getLevel() * 250L;

        return new AuthDtos.UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                round2(user.getBalance()),
                round2(user.getTotalWagered()),
                round2(user.getTotalWon()),
                user.getXp(),
                user.getLevel(),
                xpForNext,
                user.getSugarCharge(),
                user.getFreeSpinsRemaining(),
                user.getBonusPicksAvailable(),
                dailyAvailable,
                nextDailyAt,
                user.isActive(),
                user.getCreatedAt()
        );
    }

    public static double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
