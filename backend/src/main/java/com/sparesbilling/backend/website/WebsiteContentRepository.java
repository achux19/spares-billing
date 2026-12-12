package com.sparesbilling.backend.website;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/** Filtered to one shop by Hibernate (@TenantId). */
public interface WebsiteContentRepository extends JpaRepository<WebsiteContent, Long> {
    Optional<WebsiteContent> findByContentKey(String key);
}
