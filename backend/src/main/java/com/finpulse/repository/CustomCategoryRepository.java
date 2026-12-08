package com.finpulse.repository;

import com.finpulse.entity.CustomCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CustomCategoryRepository extends JpaRepository<CustomCategory, Long> {
    List<CustomCategory> findByUserId(Long userId);
    Optional<CustomCategory> findByIdAndUserId(Long id, Long userId);
}
