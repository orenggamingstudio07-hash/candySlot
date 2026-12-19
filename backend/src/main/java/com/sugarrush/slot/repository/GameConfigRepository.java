package com.sugarrush.slot.repository;

import com.sugarrush.slot.model.GameConfig;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface GameConfigRepository extends MongoRepository<GameConfig, String> {
}
