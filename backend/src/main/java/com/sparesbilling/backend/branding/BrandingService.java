package com.sparesbilling.backend.branding;

import com.sparesbilling.backend.common.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class BrandingService {

    private static final int MAX_BYTES = 100 * 1024;

    private final BrandingRepository repository;

    @Transactional(readOnly = true)
    public Branding find() {
        if (!com.sparesbilling.backend.tenant.TenantContext.hasTenant()) {
            // login page / Super Admin: no shop yet, show the platform default (never another shop's branding)
            Branding def = new Branding();
            def.setAppName("Spares Billing");
            return def;
        }
        return repository.findFirstByOrderByIdAsc().orElseThrow(() -> new NotFoundException("Branding not found"));
    }

    @Transactional
    public BrandingResponse rename(String appName) {
        Branding b = find();
        b.setAppName(appName.trim());
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    @Transactional
    public BrandingResponse setFavicon(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose an image file");
        if (file.getSize() > MAX_BYTES) throw new IllegalArgumentException("Image must be 100 KB or smaller");
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the file");
        }
        String type = detectType(data);
        if (type == null) throw new IllegalArgumentException("Use a PNG, JPG, WEBP or ICO image");
        Branding b = find();
        b.setFaviconData(data);
        b.setFaviconType(type);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    private static final int MAX_LOGO_BYTES = 300 * 1024;

    /** Logo printed on every PDF. PNG, JPG or WEBP only (no SVG: it can carry scripts). */
    @Transactional
    public BrandingResponse setLogo(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose an image first");
        if (file.getSize() > MAX_LOGO_BYTES) throw new IllegalArgumentException("Logo must be 300 KB or smaller");
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the file");
        }
        String type = detectType(data);
        if (type == null || type.equals("image/x-icon")) throw new IllegalArgumentException("Use a PNG, JPG or WEBP image");
        Branding b = find();
        b.setLogoData(data);
        b.setLogoType(type);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    /** A separate logo for the customer website. Same rules as the print logo; when empty the website uses the print logo. */
    @Transactional
    public BrandingResponse setSiteLogo(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose an image first");
        if (file.getSize() > MAX_LOGO_BYTES) throw new IllegalArgumentException("Logo must be 300 KB or smaller");
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the file");
        }
        String type = detectType(data);
        if (type == null || type.equals("image/x-icon")) throw new IllegalArgumentException("Use a PNG, JPG or WEBP image");
        Branding b = find();
        b.setSiteLogoData(data);
        b.setSiteLogoType(type);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    private static final int MAX_HERO_BYTES = 2 * 1024 * 1024;

    /** The big photo at the top of the website home page. PNG, JPG or WEBP, up to 2 MB. */
    @Transactional
    public BrandingResponse setHero(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose a photo first");
        if (file.getSize() > MAX_HERO_BYTES) throw new IllegalArgumentException("Photo must be 2 MB or smaller");
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the file");
        }
        String type = detectType(data);
        if (type == null || type.equals("image/x-icon")) throw new IllegalArgumentException("Use a PNG, JPG or WEBP photo");
        Branding b = find();
        b.setHeroData(data);
        b.setHeroType(type);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    @Transactional
    public BrandingResponse clearHero() {
        Branding b = find();
        b.setHeroData(null);
        b.setHeroType(null);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    @Transactional
    public BrandingResponse clearSiteLogo() {
        Branding b = find();
        b.setSiteLogoData(null);
        b.setSiteLogoType(null);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    @Transactional
    public BrandingResponse setLogoSize(int heightMm, int widthMm) {
        if (heightMm < 8 || heightMm > 50) throw new IllegalArgumentException("Logo height must be between 8 and 50 mm");
        if (widthMm < 15 || widthMm > 120) throw new IllegalArgumentException("Logo width must be between 15 and 120 mm");
        Branding b = find();
        b.setLogoWidthMm(widthMm);
        b.setLogoHeightMm(heightMm);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    @Transactional
    public BrandingResponse clearLogo() {
        Branding b = find();
        b.setLogoData(null);
        b.setLogoType(null);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    @Transactional
    public BrandingResponse clearFavicon() {
        Branding b = find();
        b.setFaviconData(null);
        b.setFaviconType(null);
        b.setUpdatedAt(LocalDateTime.now());
        return BrandingResponse.from(b);
    }

    /** The type comes from the file's own first bytes, never from what the browser claims. SVG is refused on purpose. */
    private static String detectType(byte[] d) {
        if (d.length < 12) return null;
        if ((d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') return "image/png";
        if ((d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (d[0] == 0 && d[1] == 0 && d[2] == 1 && d[3] == 0) return "image/x-icon";
        if (d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F'
                && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') return "image/webp";
        return null;
    }
}