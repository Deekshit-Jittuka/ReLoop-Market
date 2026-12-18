package com.reloop.repository;

import com.reloop.entity.MaterialCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MaterialCategoryRepository extends JpaRepository<MaterialCategory, Long> {
    List<MaterialCategory> findAllByOrderByNameAsc();

    Optional<MaterialCategory> findByName(String name);
}
