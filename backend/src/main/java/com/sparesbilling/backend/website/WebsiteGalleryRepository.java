package com.sparesbilling.backend.website;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/** Filtered to one shop by Hibernate (@TenantId). The list queries never load the photo bytes. */
public interface WebsiteGalleryRepository extends JpaRepository<WebsiteGallery, Long> {

    /** rows of {id, caption, sizeBytes} in display order */
    @Query("select g.id, g.caption, g.sizeBytes from WebsiteGallery g where g.groupName = :group order by g.sortOrder, g.id")
    List<Object[]> infoFor(@Param("group") String group);

    long countByGroupName(String group);

    @Query("select coalesce(sum(g.sizeBytes), 0) from WebsiteGallery g")
    long totalBytes();

    @Query("select coalesce(max(g.sortOrder), 0) from WebsiteGallery g where g.groupName = :group")
    int maxSort(@Param("group") String group);
}
