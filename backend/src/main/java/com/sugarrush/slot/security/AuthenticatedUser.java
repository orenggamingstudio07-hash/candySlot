package com.sugarrush.slot.security;

public record AuthenticatedUser(String userId, String username, String role) {
}
