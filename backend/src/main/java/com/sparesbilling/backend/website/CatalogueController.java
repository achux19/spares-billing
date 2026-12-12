package com.sparesbilling.backend.website;

import com.sparesbilling.backend.branding.BrandingRepository;
import com.sparesbilling.backend.catalog.Product;
import com.sparesbilling.backend.shop.ShopSettings;
import com.sparesbilling.backend.shop.ShopSettingsRepository;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

/**
 * Data for the printable catalogue (owner only, "Customer website" module). Built field by field:
 * no cost, supplier, discount, rack or exact stock. Prices are included only when the owner asks for them.
 */
@RestController
@RequestMapping("/api/website-catalogue")
@PreAuthorize("hasRole('OWNER')")
@RequiredArgsConstructor
public class CatalogueController {

    private static final int HARD_MAX = 600;

    public record Info(String shopName, String address, String pincode, String phone, String whatsapp, String email,
                       String mapUrl, String tagline, String about, String hours, String serviceText, String commitmentText,
                       String accentColor, boolean hasLogo, boolean hasHero, Map<String, String> content) {}
    public record Cat(Long id, String name, long count) {}
    public record Item(Long id, String partNumber, String name, String brand, String category, String vehicleCompatibility,
                       String unit, BigDecimal price, Long imageId) {}
    public record Data(Info info, List<Cat> categories, List<Item> products, long total, boolean truncated,
                       List<Long> galleryIds, boolean hoseOn) {}

    private final ShopSettingsRepository shopSettingsRepository;
    private final WebsiteSettingsRepository settingsRepository;
    private final BrandingRepository brandingRepository;
    private final WebsiteContentRepository contentRepository;
    private final WebsiteGalleryService galleryService;
    private final ProductImageRepository imageRepository;
    private final EntityManager em;

    @GetMapping("/data")
    @Transactional(readOnly = true)
    public Data data(@RequestParam(required = false) List<Long> categoryIds,
                     @RequestParam(defaultValue = "false") boolean products,
                     @RequestParam(defaultValue = "false") boolean prices,
                     @RequestParam(defaultValue = "300") int max) {
        ShopSettings s = shopSettingsRepository.findFirstByOrderByIdAsc().orElseThrow();
        WebsiteSettings w = settingsRepository.findFirstByOrderByIdAsc().orElse(null);
        var br = brandingRepository.findFirstByOrderByIdAsc().orElse(null);
        Map<String, String> content = new LinkedHashMap<>();
        for (WebsiteContent c : contentRepository.findAll()) content.put(c.getContentKey(), c.getContentValue());
        Info info = new Info(s.getShopName(), s.getAddress(), s.getPincode(),
                w != null && w.getPhone() != null ? w.getPhone() : s.getPhone(),
                w == null ? null : w.getWhatsapp(), w == null ? null : w.getEmail(), w == null ? null : w.getMapUrl(),
                w == null ? null : w.getTagline(), w == null ? null : w.getAbout(), w == null ? null : w.getHours(),
                w == null ? null : w.getServiceText(), w == null ? null : w.getCommitmentText(),
                w == null ? null : w.getAccentColor(),
                br != null && (br.getSiteLogoData() != null || br.getLogoData() != null),
                br != null && br.getHeroData() != null, content);

        List<Cat> cats = new ArrayList<>();
        for (Object[] r : em.createQuery("select c.id, c.name, count(p) from Product p join p.category c "
                + "where p.active = true and p.showOnWebsite = true group by c.id, c.name order by c.name", Object[].class).getResultList()) {
            cats.add(new Cat((Long) r[0], (String) r[1], (Long) r[2]));
        }

        List<Item> items = new ArrayList<>();
        long total = 0;
        if (products) {
            String where = "p.active = true and p.showOnWebsite = true"
                    + (categoryIds != null && !categoryIds.isEmpty() ? " and p.category.id in :cats" : "");
            var count = em.createQuery("select count(p) from Product p where " + where, Long.class);
            var q = em.createQuery("select p from Product p left join fetch p.brand left join fetch p.category cat where " + where
                    + " order by case when cat is null then 1 else 0 end, cat.name, p.name, p.id", Product.class);
            if (categoryIds != null && !categoryIds.isEmpty()) { count.setParameter("cats", categoryIds); q.setParameter("cats", categoryIds); }
            total = count.getSingleResult();
            List<Product> list = q.setMaxResults(Math.min(Math.max(max, 1), HARD_MAX)).getResultList();
            Map<Long, Long> photo = new HashMap<>();
            if (!list.isEmpty()) {
                for (Object[] row : imageRepository.idsFor(list.stream().map(Product::getId).toList())) {
                    photo.putIfAbsent((Long) row[0], (Long) row[1]);
                }
            }
            for (Product p : list) {
                items.add(new Item(p.getId(), p.getPartNumber(), p.getName(),
                        p.getBrand() == null ? null : p.getBrand().getName(),
                        p.getCategory() == null ? null : p.getCategory().getName(),
                        p.getVehicleCompatibility(), p.getUnit() == null ? "NOS" : p.getUnit(),
                        prices ? p.getSellingPrice() : null, photo.get(p.getId())));
            }
        }
        List<Long> gallery = galleryService.list("hose").stream().map(WebsiteGalleryService.Item::id).toList();
        return new Data(info, cats, items, total, total > items.size(), gallery,
                "true".equals(content.get("hose.enabled")));
    }

    /** A hose gallery photo for the catalogue (the owner's login is needed, as for the other app photos). */
    @GetMapping("/gallery/{id}")
    public ResponseEntity<byte[]> gallery(@PathVariable Long id) {
        return ProductImageController.jpeg(galleryService.data(id, true));
    }
}
