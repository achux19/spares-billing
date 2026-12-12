package com.sparesbilling.backend.website;

import com.sparesbilling.backend.branding.Branding;
import com.sparesbilling.backend.branding.BrandingRepository;
import com.sparesbilling.backend.catalog.Brand;
import com.sparesbilling.backend.catalog.Category;
import com.sparesbilling.backend.catalog.Product;
import com.sparesbilling.backend.catalog.ProductRepository;
import com.sparesbilling.backend.common.NotFoundException;
import com.sparesbilling.backend.shop.ShopSettings;
import com.sparesbilling.backend.shop.ShopSettingsRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * Reads for the public website. The shop is set by PublicSiteFilter (from the web address), and Hibernate
 * then filters every query to that shop. Each answer is built field by field, so a private column can
 * never leak by accident.
 */
@Service
@RequiredArgsConstructor
public class PublicSiteService {

    private final WebsiteSettingsRepository settingsRepository;
    private final ShopSettingsRepository shopSettingsRepository;
    private final BrandingRepository brandingRepository;
    private final ProductRepository productRepository;
    private final ProductImageRepository imageRepository;
    private final WebsiteContentRepository contentRepository;
    private final WebsiteGalleryService galleryService;
    private final EntityManager em;

    /** Throws 404 unless this shop's website is live. */
    public void requireLive() {
        settings();
    }

    private WebsiteSettings settings() {
        return settingsRepository.findFirstByOrderByIdAsc()
                .filter(WebsiteSettings::isEnabled)
                .orElseThrow(() -> new NotFoundException("Website not found"));
    }

    @Transactional(readOnly = true)
    public PublicDtos.Site site() {
        WebsiteSettings w = settings();
        ShopSettings s = shopSettingsRepository.findFirstByOrderByIdAsc()
                .orElseThrow(() -> new NotFoundException("Website not found"));
        Branding br = brandingRepository.findFirstByOrderByIdAsc().orElse(null);
        boolean hasLogo = br != null && (br.getSiteLogoData() != null || br.getLogoData() != null);
        boolean hasFavicon = br != null && br.getFaviconData() != null;
        return new PublicDtos.Site(s.getShopName(), s.getAddress(), s.getPincode(),
                w.getPhone() != null ? w.getPhone() : s.getPhone(), w.getWhatsapp(),
                w.getTheme(), w.getAccentColor(), w.getTagline(), w.getAbout(), w.getHours(),
                w.isShowPrice(), hasLogo, hasFavicon, br != null && br.getHeroData() != null, w.getEmail(), w.getMapUrl(), w.getServiceText(), w.getCommitmentText(), w.getNotice(),
                contentRepository.findAll().stream().collect(java.util.stream.Collectors.toMap(
                        WebsiteContent::getContentKey, WebsiteContent::getContentValue, (a, b) -> a, java.util.LinkedHashMap::new)));
    }

    public record Logo(String type, byte[] data) {}

    /** The website logo if the shop uploaded one, otherwise the logo used on printed bills. */
    @Transactional(readOnly = true)
    public java.util.Optional<Logo> logo() {
        settings();
        return brandingRepository.findFirstByOrderByIdAsc().flatMap(b -> {
            if (b.getSiteLogoData() != null) return java.util.Optional.of(new Logo(b.getSiteLogoType(), b.getSiteLogoData()));
            if (b.getLogoData() != null) return java.util.Optional.of(new Logo(b.getLogoType(), b.getLogoData()));
            return java.util.Optional.empty();
        });
    }

    /** The big photo for the home page, only if the shop uploaded one. */
    @Transactional(readOnly = true)
    public java.util.Optional<Logo> hero() {
        settings();
        return brandingRepository.findFirstByOrderByIdAsc()
                .filter(b -> b.getHeroData() != null)
                .map(b -> new Logo(b.getHeroType(), b.getHeroData()));
    }

    /** The shop's own icon (the one set in Shop settings) for the browser tab of the website. */
    @Transactional(readOnly = true)
    public java.util.Optional<Logo> favicon() {
        settings();
        return brandingRepository.findFirstByOrderByIdAsc()
                .filter(b -> b.getFaviconData() != null)
                .map(b -> new Logo(b.getFaviconType(), b.getFaviconData()));
    }

    @Transactional(readOnly = true)
    public PublicDtos.Page products(String q, Long categoryId, Long brandId, String sort, int page, int size) {
        WebsiteSettings w = settings();
        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            ps.add(cb.isTrue(root.<Boolean>get("active")));
            ps.add(cb.isTrue(root.<Boolean>get("showOnWebsite")));
            if (categoryId != null) ps.add(cb.equal(root.get("category").get("id"), categoryId));
            if (brandId != null) ps.add(cb.equal(root.get("brand").get("id"), brandId));
            if (q != null && !q.isBlank()) {
                Join<Product, Brand> brand = root.join("brand", JoinType.LEFT);
                String text = q.trim();
                if (text.length() > 60) text = text.substring(0, 60);
                for (String token : text.toLowerCase().split("\\s+")) {
                    String like = "%" + token.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                    ps.add(cb.or(
                            cb.like(cb.lower(root.<String>get("partNumber")), like, '\\'),
                            cb.like(cb.lower(root.<String>get("name")), like, '\\'),
                            cb.like(cb.lower(root.<String>get("vehicleCompatibility")), like, '\\'),
                            cb.like(cb.lower(brand.<String>get("name")), like, '\\')));
                }
            }
            return cb.and(ps.toArray(new Predicate[0]));
        };
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 48),
                "new".equals(sort) ? Sort.by("id").descending() : Sort.by("name").ascending().and(Sort.by("id").ascending()));
        Page<Product> result = productRepository.findAll(spec, pageable);
        java.util.Map<Long, List<Long>> photos = new java.util.HashMap<>();
        List<Long> ids = result.getContent().stream().map(Product::getId).toList();
        if (!ids.isEmpty()) {
            for (Object[] row : imageRepository.idsFor(ids)) {
                photos.computeIfAbsent((Long) row[0], k -> new ArrayList<>()).add((Long) row[1]);
            }
        }
        return new PublicDtos.Page(result.getContent().stream()
                .map(p -> toPublic(p, w, photos.getOrDefault(p.getId(), List.of()))).toList(),
                result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public PublicDtos.Product product(Long id) {
        WebsiteSettings w = settings();
        Product p = productRepository.findById(id)
                .filter(x -> x.isActive() && x.isShowOnWebsite())
                .orElseThrow(() -> new NotFoundException("Part not found"));
        List<Long> photos = imageRepository.idsFor(List.of(p.getId())).stream().map(r -> (Long) r[1]).toList();
        return toPublic(p, w, photos);
    }

    /** One photo of a visible part. Hidden or inactive parts' photos are not served. */
    @Transactional(readOnly = true)
    public byte[] image(Long imageId, boolean thumb) {
        settings();
        ProductImage img = imageRepository.findById(imageId)
                .orElseThrow(() -> new NotFoundException("Photo not found"));
        productRepository.findById(img.getProductId())
                .filter(x -> x.isActive() && x.isShowOnWebsite())
                .orElseThrow(() -> new NotFoundException("Photo not found"));
        return thumb ? img.getThumbData() : img.getFullData();
    }

    @Transactional(readOnly = true)
    public List<PublicDtos.GalleryItem> gallery(String group) {
        return galleryService.publicList(group).stream().map(i -> new PublicDtos.GalleryItem(i.id(), i.caption())).toList();
    }

    @Transactional(readOnly = true)
    public byte[] galleryImage(Long id, boolean thumb) {
        return galleryService.publicData(id, thumb);
    }

    /** Categories that have at least one visible part (for the filter list). */
    @Transactional(readOnly = true)
    public List<PublicDtos.Category> categories() {
        settings();
        // one photo per category: the first photo of any shown part in it
        java.util.Map<Long, Long> photo = new java.util.HashMap<>();
        for (Object[] r : em.createQuery("select p.category.id, i.id from ProductImage i, Product p "
                        + "where i.productId = p.id and p.active = true and p.showOnWebsite = true and p.category is not null "
                        + "order by i.sortOrder, i.id", Object[].class).getResultList()) {
            photo.putIfAbsent((Long) r[0], (Long) r[1]);
        }
        return em.createQuery("select distinct c from Product p join p.category c "
                        + "where p.active = true and p.showOnWebsite = true order by c.name", Category.class)
                .getResultList().stream().map(c -> new PublicDtos.Category(c.getId(), c.getName(), photo.get(c.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public List<PublicDtos.Option> brands() {
        settings();
        return em.createQuery("select distinct b from Product p join p.brand b "
                        + "where p.active = true and p.showOnWebsite = true order by b.name", Brand.class)
                .getResultList().stream().map(b -> new PublicDtos.Option(b.getId(), b.getName())).toList();
    }

    private static PublicDtos.Product toPublic(Product p, WebsiteSettings w, List<Long> photos) {
        return new PublicDtos.Product(p.getId(), p.getPartNumber(), p.getName(),
                p.getBrand() == null ? null : p.getBrand().getName(),
                p.getCategory() == null ? null : p.getCategory().getName(),
                p.getVehicleCompatibility(),
                p.getUnit() == null ? "NOS" : p.getUnit(),
                w.isShowPrice() ? p.getSellingPrice() : null,
                p.getStockQty() > 0, photos);
    }
}
