package com.sparesbilling.backend.website;

import com.sparesbilling.backend.catalog.Product;
import com.sparesbilling.backend.catalog.ProductRepository;
import com.sparesbilling.backend.common.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductImageService {

    private static final long MAX_UPLOAD_BYTES = 10L * 1024 * 1024;

    private final ProductImageRepository repository;
    private final ProductRepository productRepository;
    private final jakarta.persistence.EntityManager em;

    @Value("${app.images.max-per-part:5}")
    private int maxPerPart;

    @Value("${app.images.max-shop-mb:200}")
    private long maxShopMb;

    public record Info(Long id, int sizeKb, boolean main) {}

    public record Added(Long productId, String partNumber, String name, int photos) {}

    @Transactional(readOnly = true)
    public List<Info> list(Long productId) {
        requireProduct(productId);
        List<Info> out = new ArrayList<>();
        for (Object[] row : repository.infoFor(productId)) {
            out.add(new Info((Long) row[0], Math.max(1, ((Number) row[1]).intValue() / 1024), out.isEmpty()));
        }
        return out;
    }

    @Transactional
    public Added add(Long productId, MultipartFile file) {
        Product p = requireProduct(productId);
        byte[] raw = read(file);
        if (repository.countByProductId(productId) >= maxPerPart) {
            throw new IllegalArgumentException("A part can have at most " + maxPerPart + " photos. Delete one first");
        }
        ImageCompressor.Result r = ImageCompressor.compress(raw);
        int size = r.full().length + r.thumb().length;
        if (repository.totalBytes() + size > maxShopMb * 1024 * 1024) {
            throw new IllegalArgumentException("Photo storage for this shop is full (" + maxShopMb + " MB). Delete some photos");
        }
        ProductImage img = new ProductImage();
        img.setProductId(productId);
        img.setSortOrder(repository.maxSort(productId) + 1);
        img.setFullData(r.full());
        img.setThumbData(r.thumb());
        img.setSizeBytes(size);
        repository.save(img);
        return new Added(p.getId(), p.getPartNumber(), p.getName(), (int) repository.countByProductId(productId));
    }

    /**
     * For bulk upload: the photo's file name is the part number. File names cannot contain "/" (a Mac shows it as ":"),
     * so a part number like 320/04134 may arrive as 320:04134 or 320-04134. If the exact number is not found, parts are
     * matched ignoring case and every character that is not a letter or digit.
     */
    @Transactional
    public Added addByPartNumber(String partNumber, MultipartFile file) {
        String pn = partNumber == null ? "" : partNumber.trim();
        if (pn.isEmpty()) throw new IllegalArgumentException("Part number is empty");
        List<Long> ids = productRepository.findByPartNumberIgnoreCase(pn).stream().map(Product::getId).toList();
        if (ids.isEmpty()) {
            String key = pn.replaceAll("[^A-Za-z0-9]", "").toLowerCase();
            if (!key.isEmpty()) {
                // native SQL is not filtered by shop automatically, so the shop is named here
                @SuppressWarnings("unchecked")
                List<Number> found = em.createNativeQuery("SELECT id FROM products WHERE shop_id = :shop "
                                + "AND lower(regexp_replace(part_number, '[^A-Za-z0-9]', '', 'g')) = :key")
                        .setParameter("shop", com.sparesbilling.backend.tenant.TenantContext.requireShopId())
                        .setParameter("key", key).getResultList();
                ids = found.stream().map(Number::longValue).toList();
            }
        }
        if (ids.isEmpty()) throw new NotFoundException("No part with number " + pn);
        if (ids.size() > 1) throw new IllegalArgumentException("More than one part matches " + pn + ". Add its photo from the part itself");
        return add(ids.get(0), file);
    }

    @Transactional
    public void makeMain(Long imageId) {
        ProductImage img = repository.findById(imageId).orElseThrow(() -> new NotFoundException("Photo not found"));
        img.setSortOrder(repository.minSort(img.getProductId()) - 1);
    }

    @Transactional
    public void delete(Long imageId) {
        ProductImage img = repository.findById(imageId).orElseThrow(() -> new NotFoundException("Photo not found"));
        repository.delete(img);
    }

    @Transactional(readOnly = true)
    public byte[] data(Long imageId, boolean thumb) {
        ProductImage img = repository.findById(imageId).orElseThrow(() -> new NotFoundException("Photo not found"));
        return thumb ? img.getThumbData() : img.getFullData();
    }

    private Product requireProduct(Long productId) {
        return productRepository.findById(productId).orElseThrow(() -> new NotFoundException("Part not found"));
    }

    private static byte[] read(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose a photo first");
        if (file.getSize() > MAX_UPLOAD_BYTES) throw new IllegalArgumentException("Photo is over 10 MB. Please choose a smaller one");
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the file");
        }
    }
}
