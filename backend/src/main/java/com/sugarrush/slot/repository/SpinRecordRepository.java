package com.sugarrush.slot.repository;

import com.sugarrush.slot.model.SpinRecord;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface SpinRecordRepository extends MongoRepository<SpinRecord, String> {
    List<SpinRecord> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);
    List<SpinRecord> findAllByOrderByCreatedAtDesc(Pageable pageable);
    List<SpinRecord> findTop10ByTotalWinGreaterThanOrderByTotalWinDesc(double minWin);
}
