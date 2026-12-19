package com.sugarrush.slot.repository;

import com.sugarrush.slot.model.AdminAuditLog;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface AdminAuditLogRepository extends MongoRepository<AdminAuditLog, String> {
    List<AdminAuditLog> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
