package com.sugarrush.slot.repository;

import com.sugarrush.slot.model.SlotSymbol;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface SlotSymbolRepository extends MongoRepository<SlotSymbol, String> {
    Optional<SlotSymbol> findByCode(String code);
    List<SlotSymbol> findAllByOrderBySortOrderAsc();
    List<SlotSymbol> findByActiveTrueOrderBySortOrderAsc();
}
