package com.sparesbilling.backend.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductPriceRepository extends JpaRepository<ProductPrice, Long> {
    Optional<ProductPrice> findFirstByProductIdOrderByIdDesc(Long productId);

    List<ProductPrice> findTop30ByProductIdOrderByIdDesc(Long productId);
}
