package com.sparesbilling.backend.website;

import com.sparesbilling.backend.common.NotFoundException;
import com.sparesbilling.backend.feature.Feature;
import com.sparesbilling.backend.feature.FeatureService;
import com.sparesbilling.backend.tenant.ShopRepository;
import com.sparesbilling.backend.tenant.ShopStatus;
import com.sparesbilling.backend.tenant.TenantContext;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/** sitemap.xml and robots.txt for the shop whose address is being visited, and the HTTPS-certificate check. */
@Service
@RequiredArgsConstructor
public class SeoService {

    private static final Pattern CODE = Pattern.compile("^[a-z0-9][a-z0-9-]{1,29}$");
    private static final int MAX_URLS = 5000;

    private final ShopRepository shopRepository;
    private final FeatureService featureService;
    private final PublicSiteService siteService;
    private final EntityManager em;
    private final WebsiteContentRepository contentRepository;

    @Value("${app.public-site.base-domain:achux.in}")
    private String baseDomain;

    private String origin() {
        String code = shopRepository.findById(TenantContext.requireShopId()).map(s -> s.getCode())
                .orElseThrow(() -> new NotFoundException("Website not found"));
        return "https://" + code + "." + baseDomain;
    }

    @Transactional(readOnly = true)
    public String sitemap() {
        siteService.requireLive();
        String origin = origin();
        StringBuilder sb = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
                + "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        for (String path : List.of("/", "/products", "/what-we-do", "/about", "/documents", "/contact")) {
            sb.append("<url><loc>").append(origin).append(path).append("</loc></url>\n");
        }
        if (contentRepository.findByContentKey("hose.enabled").map(c -> "true".equals(c.getContentValue())).orElse(false)) {
            sb.append("<url><loc>").append(origin).append("/hose-crimping</loc></url>\n");
        }
        @SuppressWarnings("unchecked")
        List<Long> ids = em.createQuery("select p.id from Product p where p.active = true and p.showOnWebsite = true order by p.id")
                .setMaxResults(MAX_URLS).getResultList();
        for (Long id : ids) sb.append("<url><loc>").append(origin).append("/part/").append(id).append("</loc></url>\n");
        return sb.append("</urlset>\n").toString();
    }

    /** Staging must never appear in Google. */
    @Transactional(readOnly = true)
    public String robots() {
        siteService.requireLive();
        if (baseDomain.toLowerCase(Locale.ROOT).startsWith("staging.")) return "User-agent: *\nDisallow: /\n";
        return "User-agent: *\nAllow: /\nSitemap: " + origin() + "/sitemap.xml\n";
    }

    /**
     * Asked by the web server before it gets an HTTPS certificate for a new address: only real, live shop
     * websites may get one, so nobody can make the server request certificates for random names.
     */
    @Transactional(readOnly = true)
    public boolean domainIsLiveSite(String domain) {
        if (domain == null) return false;
        String d = domain.toLowerCase(Locale.ROOT).trim();
        String suffix = "." + baseDomain.toLowerCase(Locale.ROOT);
        if (!d.endsWith(suffix)) return false;
        String code = d.substring(0, d.length() - suffix.length());
        if (!CODE.matcher(code).matches()) return false;
        return shopRepository.findByCode(code).filter(s -> s.getStatus() == ShopStatus.ACTIVE)
                .filter(s -> featureService.enabledFor(s.getId()).contains(Feature.WEBSITE))
                .map(s -> !em.createNativeQuery("SELECT 1 FROM shop_website WHERE shop_id = :id AND enabled = TRUE")
                        .setParameter("id", s.getId()).getResultList().isEmpty())
                .orElse(false);
    }
}
