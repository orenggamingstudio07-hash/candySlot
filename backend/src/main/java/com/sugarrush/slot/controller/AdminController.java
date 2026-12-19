package com.sugarrush.slot.controller;

import com.sugarrush.slot.dto.AdminDtos;
import com.sugarrush.slot.dto.AuthDtos;
import com.sugarrush.slot.model.*;
import com.sugarrush.slot.security.AuthenticatedUser;
import com.sugarrush.slot.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return adminService.getDashboardMetrics();
    }

    @GetMapping("/players")
    public List<AuthDtos.UserProfileResponse> listPlayers() {
        return adminService.listPlayers();
    }

    @PatchMapping("/players/{id}/balance")
    public AuthDtos.UserProfileResponse adjustBalance(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable String id,
            @Valid @RequestBody AdminDtos.BalanceAdjustRequest request
    ) {
        return adminService.adjustPlayerBalance(admin.username(), id, request);
    }

    @PatchMapping("/players/{id}/status")
    public AuthDtos.UserProfileResponse toggleStatus(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable String id,
            @Valid @RequestBody AdminDtos.StatusToggleRequest request
    ) {
        return adminService.togglePlayerStatus(admin.username(), id, request.active());
    }

    @PostMapping("/players/{id}/free-spins")
    public AuthDtos.UserProfileResponse grantFreeSpins(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable String id,
            @Valid @RequestBody AdminDtos.GrantFreeSpinsRequest request
    ) {
        return adminService.grantFreeSpins(admin.username(), id, request.freeSpins());
    }

    @GetMapping("/symbols")
    public List<SlotSymbol> listSymbols() {
        return adminService.listSymbols();
    }

    @PutMapping("/symbols/{id}")
    public SlotSymbol updateSymbol(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable String id,
            @Valid @RequestBody AdminDtos.UpdateSymbolRequest request
    ) {
        return adminService.updateSymbol(admin.username(), id, request);
    }

    @GetMapping("/config")
    public GameConfig getConfig() {
        return adminService.getConfig();
    }

    @PutMapping("/config")
    public GameConfig updateConfig(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @Valid @RequestBody AdminDtos.UpdateConfigRequest request
    ) {
        return adminService.updateConfig(admin.username(), request);
    }

    @GetMapping("/spins")
    public List<SpinRecord> listSpins() {
        return adminService.listRecentSpins();
    }

    @GetMapping("/transactions")
    public List<TransactionRecord> listTransactions() {
        return adminService.listRecentTransactions();
    }

    @GetMapping("/audit-logs")
    public List<AdminAuditLog> listAuditLogs() {
        return adminService.listAuditLogs();
    }
}
