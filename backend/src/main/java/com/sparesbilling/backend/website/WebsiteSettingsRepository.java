package com.sparesbilling.backend.website;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WebsiteSettingsRepository extends JpaRepository<WebsiteSettings, Long> {
    /** The logged-in (or visiting) shop's row: the shop filter leaves at most one. */
    Optional<WebsiteSettings> findFirstByOrderByIdAsc();
}
