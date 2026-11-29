package com.sparesbilling.backend.website;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;

public interface WebsiteEnquiryRepository extends JpaRepository<WebsiteEnquiry, Long> {
    Page<WebsiteEnquiry> findByStatusOrderByIdDesc(String status, Pageable pageable);

    Page<WebsiteEnquiry> findAllByOrderByIdDesc(Pageable pageable);

    long countByStatus(String status);

    long countByCreatedAtAfter(LocalDateTime time);
}
