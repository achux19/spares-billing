package com.sparesbilling.backend.website;

import com.sparesbilling.backend.tenant.ShopRepository;
import com.sparesbilling.backend.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class WebsiteSettingsService {

    private final WebsiteSettingsRepository repository;
    private final ShopRepository shopRepository;

    @Value("${app.public-site.base-domain:achux.in}")
    private String baseDomain;

    /** Where this shop's website lives, e.g. https://classic.achux.in */
    private String siteUrl() {
        return shopRepository.findById(TenantContext.requireShopId())
                .map(sh -> "https://" + sh.getCode() + "." + baseDomain).orElse(null);
    }

    @Transactional(readOnly = true)
    public WebsiteSettingsResponse get() {
        return repository.findFirstByOrderByIdAsc()
                .map(w -> WebsiteSettingsResponse.from(w, siteUrl())).orElseGet(() -> WebsiteSettingsResponse.defaults(siteUrl()));
    }

    @Transactional
    public WebsiteSettingsResponse save(WebsiteSettingsRequest req) {
        WebsiteSettings w = repository.findFirstByOrderByIdAsc().orElseGet(WebsiteSettings::new);
        w.setEnabled(req.enabled());
        w.setShowPrice(req.showPrice());
        w.setWhatsapp(blank(req.whatsapp()));
        w.setPhone(blank(req.phone()));
        w.setTheme(req.theme() == null ? "BLACK_YELLOW" : req.theme());
        w.setAccentColor(blank(req.accentColor()));
        w.setTagline(blank(req.tagline()));
        w.setAbout(blank(req.about()));
        w.setHours(blank(req.hours()));
        w.setEmail(blank(req.email()));
        w.setMapUrl(blank(req.mapUrl()));
        w.setServiceText(blank(req.serviceText()));
        w.setCommitmentText(blank(req.commitmentText()));
        w.setNotice(blank(req.notice()));
        w.setUpdatedAt(LocalDateTime.now());
        return WebsiteSettingsResponse.from(repository.save(w), siteUrl());
    }

    private static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
