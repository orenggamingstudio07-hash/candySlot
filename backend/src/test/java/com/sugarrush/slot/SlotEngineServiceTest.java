package com.sugarrush.slot;

import com.sugarrush.slot.dto.GameDtos;
import com.sugarrush.slot.engine.PaylineDefinitions;
import com.sugarrush.slot.engine.SlotOutcomeEngine;
import com.sugarrush.slot.exception.GlobalExceptionHandler.ApiException;
import com.sugarrush.slot.model.*;
import com.sugarrush.slot.repository.*;
import com.sugarrush.slot.security.JwtService;
import com.sugarrush.slot.service.AuthService;
import com.sugarrush.slot.service.SlotEngineService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SlotEngineServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private SlotSymbolRepository symbolRepository;
    @Mock private GameConfigRepository configRepository;
    @Mock private SpinRecordRepository spinRecordRepository;
    @Mock private TransactionRecordRepository transactionRepository;

    private SlotEngineService slotEngineService;
    private User player;
    private GameConfig config;

    @BeforeEach
    void setUp() {
        AuthService authService = new AuthService(
                userRepository,
                transactionRepository,
                new BCryptPasswordEncoder(),
                new JwtService("TestJwtSecretKeyForCandySlot3DUnitTests2026!", 3600000),
                5000.0
        );
        slotEngineService = new SlotEngineService(
                userRepository,
                symbolRepository,
                configRepository,
                spinRecordRepository,
                transactionRepository,
                authService,
                new SlotOutcomeEngine()
        );

        config = new GameConfig();
        player = new User();
        player.setId("u1");
        player.setUsername("testcandy");
        player.setEmail("test@candy.local");
        player.setRole("PLAYER");
        player.setBalance(1000.0);
        player.setLevel(1);
        player.setActive(true);
    }

    @Test
    void spinExecutesAndUpdatesUserState() {
        List<SlotSymbol> symbols = List.of(
                new SlotSymbol("LEMON_GEM", "Lemon Drop", "", "#FDE047", "#F59E0B", "LOW", 24, 3, 9, 30, false, false, false, true, 1),
                new SlotSymbol("APPLE_RING", "Sour Apple", "", "#4ADE80", "#16A34A", "LOW", 22, 3, 9, 30, false, false, false, true, 2),
                new SlotSymbol("BLUEBERRY_ORB", "Blueberry", "", "#38BDF8", "#0284C7", "LOW", 20, 4, 11, 37.5, false, false, false, true, 3),
                new SlotSymbol("ORANGE_STAR", "Orange Star", "", "#FB923C", "#EA580C", "MEDIUM", 16, 8, 27.5, 90, false, false, false, true, 4),
                new SlotSymbol("GRAPE_BEAR", "Grape Bear", "", "#C084FC", "#7E22CE", "MEDIUM", 14, 10, 35, 125, false, false, false, true, 5),
                new SlotSymbol("STRAWBERRY_HEART", "Strawberry", "", "#FB7185", "#E11D48", "HIGH", 10, 12.5, 45, 160, false, false, false, true, 6),
                new SlotSymbol("WILD_PEPPERMINT", "Wild", "", "#FFF", "#EF4444", "SPECIAL", 6, 20, 80, 300, true, false, false, true, 7),
                new SlotSymbol("SCATTER_COLOR_BOMB", "Bonus Coin", "", "#451A03", "#F472B6", "SPECIAL", 5, 0, 0, 0, false, true, false, true, 8),
                new SlotSymbol("JACKPOT_GOLD_BONBON", "Golden Bonbon", "", "#FACC15", "#B45309", "SPECIAL", 3, 15, 55, 200, false, false, true, true, 9)
        );

        when(configRepository.findById(GameConfig.DEFAULT_ID)).thenReturn(Optional.of(config));
        when(userRepository.findById("u1")).thenReturn(Optional.of(player));
        when(symbolRepository.findByActiveTrueOrderBySortOrderAsc()).thenReturn(symbols);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(configRepository.save(any(GameConfig.class))).thenAnswer(inv -> inv.getArgument(0));
        when(spinRecordRepository.save(any(SpinRecord.class))).thenAnswer(inv -> inv.getArgument(0));

        GameDtos.SpinResponse res = slotEngineService.spin("u1", new GameDtos.SpinRequest(25.0, "NONE"));

        assertNotNull(res.spinRecord());
        assertEquals(1, res.spinRecord().getCascades().size());
        assertEquals(3, res.spinRecord().getCascades().get(0).getGrid().size());
        assertEquals(5, res.spinRecord().getCascades().get(0).getGrid().get(0).size());
        assertEquals(1L, config.getTotalSpinsCount());
        assertEquals(25.0, config.getTotalBetVolume());
        assertTrue(res.user().sugarCharge() >= 15);
        assertTrue(res.user().xp() > 0);
    }

    @Test
    void spinRejectsInsufficientBalance() {
        player.setBalance(5.0);
        when(configRepository.findById(GameConfig.DEFAULT_ID)).thenReturn(Optional.of(config));
        when(userRepository.findById("u1")).thenReturn(Optional.of(player));

        ApiException ex = assertThrows(ApiException.class,
                () -> slotEngineService.spin("u1", new GameDtos.SpinRequest(25.0, "NONE")));
        assertTrue(ex.getMessage().contains("Insufficient coin balance"));
    }

    @Test
    void evaluates50PaylinesWildMultipliersAndCoinBonus() {
        assertEquals(50, SlotEngineService.PAYLINES.size());
        for (List<Integer> line : SlotEngineService.PAYLINES) {
            assertEquals(5, line.size());
            for (int row : line) {
                assertTrue(row >= 0 && row < 3);
            }
        }

        Map<String, SlotSymbol> symbolMap = List.of(
                new SlotSymbol("LEMON_GEM", "Lemon Drop", "", "#FDE047", "#F59E0B", "LOW", 24, 3, 9, 30, false, false, false, true, 1),
                new SlotSymbol("APPLE_RING", "Sour Apple", "", "#4ADE80", "#16A34A", "LOW", 22, 3, 9, 30, false, false, false, true, 2),
                new SlotSymbol("BLUEBERRY_ORB", "Blueberry", "", "#38BDF8", "#0284C7", "LOW", 20, 4, 11, 37.5, false, false, false, true, 3),
                new SlotSymbol("ORANGE_STAR", "Orange Star", "", "#FB923C", "#EA580C", "MEDIUM", 16, 8, 27.5, 90, false, false, false, true, 4),
                new SlotSymbol("GRAPE_BEAR", "Grape Bear", "", "#C084FC", "#7E22CE", "MEDIUM", 14, 10, 35, 125, false, false, false, true, 5),
                new SlotSymbol("STRAWBERRY_HEART", "Strawberry", "", "#FB7185", "#E11D48", "HIGH", 10, 12.5, 45, 160, false, false, false, true, 6),
                new SlotSymbol("WILD_PEPPERMINT", "Wild", "", "#FFF", "#EF4444", "SPECIAL", 6, 20, 80, 300, true, false, false, true, 7),
                new SlotSymbol("SCATTER_COLOR_BOMB", "Bonus Coin", "", "#451A03", "#F472B6", "SPECIAL", 5, 0, 0, 0, false, true, false, true, 8),
                new SlotSymbol("JACKPOT_GOLD_BONBON", "Golden Bonbon", "", "#FACC15", "#B45309", "SPECIAL", 3, 15, 55, 200, false, false, true, true, 9)
        ).stream().collect(Collectors.toMap(SlotSymbol::getCode, s -> s));

        // Top row (paylineIndex 1 = [0,0,0,0,0]): WILD(x2) - WILD(x2) - WILD(x2) - STRAWBERRY_HEART - STRAWBERRY_HEART
        // Note 3 wilds product = 8 capped to 4x! Plus 5 Bonus Coins scattered -> triggers 6 Free Spins + Cash-on-Reels!
        PaylineDefinitions.CellData[][] grid = {
                {
                        new PaylineDefinitions.CellData("WILD_PEPPERMINT", 2, 0.0, 1),
                        new PaylineDefinitions.CellData("WILD_PEPPERMINT", 2, 0.0, 1),
                        new PaylineDefinitions.CellData("WILD_PEPPERMINT", 2, 0.0, 1),
                        new PaylineDefinitions.CellData("STRAWBERRY_HEART", 1, 0.0, 1),
                        new PaylineDefinitions.CellData("STRAWBERRY_HEART", 1, 0.0, 1)
                },
                {
                        new PaylineDefinitions.CellData("SCATTER_COLOR_BOMB", 1, 50.0, 1),
                        new PaylineDefinitions.CellData("SCATTER_COLOR_BOMB", 1, 100.0, 2),
                        new PaylineDefinitions.CellData("SCATTER_COLOR_BOMB", 1, 25.0, 1),
                        new PaylineDefinitions.CellData("SCATTER_COLOR_BOMB", 1, 25.0, 1),
                        new PaylineDefinitions.CellData("SCATTER_COLOR_BOMB", 1, 50.0, 1)
                },
                {
                        new PaylineDefinitions.CellData("LEMON_GEM", 1, 0.0, 1),
                        new PaylineDefinitions.CellData("APPLE_RING", 1, 0.0, 1),
                        new PaylineDefinitions.CellData("BLUEBERRY_ORB", 1, 0.0, 1),
                        new PaylineDefinitions.CellData("ORANGE_STAR", 1, 0.0, 1),
                        new PaylineDefinitions.CellData("GRAPE_BEAR", 1, 0.0, 1)
                }
        };

        PaylineDefinitions.GridEvaluation eval = PaylineDefinitions.evaluate(
                grid, symbolMap, "WILD_PEPPERMINT", "SCATTER_COLOR_BOMB", 100.0, false
        );

        assertEquals(5, eval.coinCount());
        assertTrue(eval.triggeredFeature());
        // Coins: 50*1 + 100*2 + 25*1 + 25*1 + 50*1 = 350.0
        assertEquals(350.0, eval.coinBonusAmount(), 0.01);
        assertTrue(eval.lineWinAmount() > 0.0);
        // Wild product cap of 4x must appear on top row win (5x Strawberry Heart = 320 * 4 = 1280)
        assertTrue(eval.winningLines().stream().anyMatch(wl -> wl.getPaylineIndex() == 1 && wl.getPayout() == 1280.0));
    }
}
