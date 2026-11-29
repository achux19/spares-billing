package com.sparesbilling.backend.website;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

/** Every query is filtered to one shop by Hibernate (@TenantId). The list queries never load the photo bytes. */
public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {

    /** rows of {id, sizeBytes}, main photo first */
    @Query("select i.id, i.sizeBytes from ProductImage i where i.productId = :productId order by i.sortOrder, i.id")
    List<Object[]> infoFor(@Param("productId") Long productId);

    /** rows of {productId, id}, in display order */
    @Query("select i.productId, i.id from ProductImage i where i.productId in :ids order by i.sortOrder, i.id")
    List<Object[]> idsFor(@Param("ids") Collection<Long> ids);

    long countByProductId(Long productId);

    @Query("select coalesce(sum(i.sizeBytes), 0) from ProductImage i")
    long totalBytes();

    @Query("select coalesce(max(i.sortOrder), 0) from ProductImage i where i.productId = :productId")
    int maxSort(@Param("productId") Long productId);

    @Query("select coalesce(min(i.sortOrder), 0) from ProductImage i where i.productId = :productId")
    int minSort(@Param("productId") Long productId);
}
