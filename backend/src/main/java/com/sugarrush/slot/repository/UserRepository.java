package com.sugarrush.slot.repository;

import com.sugarrush.slot.model.User;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByUsernameIgnoreCase(String username);
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);
    List<User> findTop10ByRoleOrderByTotalWonDesc(String role);
    List<User> findByRoleOrderByCreatedAtDesc(String role);
    long countByRole(String role);
    long countByRoleAndActiveTrue(String role);
}
