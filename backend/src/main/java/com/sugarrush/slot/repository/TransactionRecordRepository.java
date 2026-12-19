package com.sugarrush.slot.repository;

import com.sugarrush.slot.model.TransactionRecord;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface TransactionRecordRepository extends MongoRepository<TransactionRecord, String> {
    List<TransactionRecord> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);
    List<TransactionRecord> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
