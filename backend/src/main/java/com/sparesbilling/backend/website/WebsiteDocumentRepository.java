package com.sparesbilling.backend.website;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface WebsiteDocumentRepository extends JpaRepository<WebsiteDocument, Long> {
    /** rows of {id, title, sizeBytes}; the file bytes are not loaded for a list */
    @Query("select d.id, d.title, d.sizeBytes from WebsiteDocument d order by d.id desc")
    List<Object[]> summaries();
}
