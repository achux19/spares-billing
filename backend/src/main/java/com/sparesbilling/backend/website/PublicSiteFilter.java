package com.sparesbilling.backend.website;

import com.sparesbilling.backend.feature.Feature;
import com.sparesbilling.backend.feature.FeatureService;
import com.sparesbilling.backend.tenant.AppPrincipal;
import com.sparesbilling.backend.tenant.Shop;
import com.sparesbilling.backend.tenant.ShopRepository;
import com.sparesbilling.backend.tenant.ShopStatus;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * Public website requests (/api/public/**) have no login. This filter works out WHICH SHOP from the web
 * address (classic.achux.in -> shop code "classic") and sets a read-only "visitor" for that shop, so every
 * query is filtered to that shop. Only GET is allowed here (plus the contact form's one POST), and the Website module must be on for the shop.
 */
@Component
public class PublicSiteFilter extends OncePerRequestFilter {

    private static final Pattern CODE = Pattern.compile("^[a-z0-9][a-z0-9-]{1,29}$");

    private final ShopRepository shopRepository;
    private final FeatureService featureService;
    private final String baseDomain;
    private final boolean allowShopHeader;
    private final int perMinute;
    private final ConcurrentHashMap<String, long[]> hits = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, long[]> enquiryHits = new ConcurrentHashMap<>();
    private final int enquiriesPerHour;

    public PublicSiteFilter(ShopRepository shopRepository, FeatureService featureService,
                            @Value("${app.public-site.base-domain:achux.in}") String baseDomain,
                            @Value("${app.public-site.allow-shop-header:false}") boolean allowShopHeader,
                            @Value("${app.public-site.rate-limit-per-minute:120}") int perMinute,
                            @Value("${app.public-site.enquiries-per-hour:5}") int enquiriesPerHour) {
        this.enquiriesPerHour = enquiriesPerHour;
        this.shopRepository = shopRepository;
        this.featureService = featureService;
        this.baseDomain = baseDomain.toLowerCase(Locale.ROOT);
        this.allowShopHeader = allowShopHeader;
        this.perMinute = perMinute;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String uri = request.getRequestURI();
        // tls-check is asked by the web server itself (no shop in the address), see SeoService.domainIsLiveSite
        return !uri.startsWith("/api/public/") || uri.equals("/api/public/tls-check");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String method = request.getMethod();
        boolean enquiryPost = method.equals("POST") && request.getRequestURI().equals("/api/public/enquiries");
        if (!enquiryPost && !method.equals("GET") && !method.equals("HEAD") && !method.equals("OPTIONS")) {
            reject(response, 405, "Not allowed");
            return;
        }
        if (enquiryPost && !withinEnquiryLimit(clientKey(request))) {
            reject(response, 429, "Too many enquiries from this connection. Please call or WhatsApp the shop.");
            return;
        }
        if (!withinLimit(clientKey(request))) {
            reject(response, 429, "Too many requests. Please wait a minute.");
            return;
        }
        String code = resolveCode(request);
        Shop shop = code == null ? null : shopRepository.findByCode(code).orElse(null);
        if (shop == null || shop.getStatus() != ShopStatus.ACTIVE
                || !featureService.enabledFor(shop.getId()).contains(Feature.WEBSITE)) {
            reject(response, 404, "Website not found");
            return;
        }
        AppPrincipal visitor = new AppPrincipal(null, shop.getId(), "visitor", "PUBLIC");
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(visitor, null, visitor.getAuthorities()));
        chain.doFilter(request, response);
    }

    private String resolveCode(HttpServletRequest request) {
        String host = request.getServerName() == null ? "" : request.getServerName().toLowerCase(Locale.ROOT);
        String suffix = "." + baseDomain;
        if (host.endsWith(suffix)) {
            String sub = host.substring(0, host.length() - suffix.length());
            return CODE.matcher(sub).matches() ? sub : null;
        }
        if (allowShopHeader) {                       // tests and local development only
            String h = request.getHeader("X-Shop-Code");
            if (h == null) h = request.getParameter("shop");     // so <img src> works in local development
            if (h != null && CODE.matcher(h.toLowerCase(Locale.ROOT)).matches()) return h.toLowerCase(Locale.ROOT);
        }
        return null;
    }

    /** Behind the proxy the real visitor is the LAST address the proxy appended. */
    private static String clientKey(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            String[] parts = xff.split(",");
            return parts[parts.length - 1].trim();
        }
        return request.getRemoteAddr();
    }

    /** The contact form is the one public write: a few per hour per visitor is plenty for a real customer. */
    private boolean withinEnquiryLimit(String key) {
        long hour = System.currentTimeMillis() / 3600000;
        long[] w = enquiryHits.compute(key, (k, v) -> {
            if (v == null || v[0] != hour) return new long[]{hour, 1};
            v[1]++;
            return v;
        });
        if (enquiryHits.size() > 20000) enquiryHits.values().removeIf(v -> v[0] != hour);
        return w[1] <= enquiriesPerHour;
    }

    private boolean withinLimit(String key) {
        long minute = System.currentTimeMillis() / 60000;
        long[] w = hits.compute(key, (k, v) -> {
            if (v == null || v[0] != minute) return new long[]{minute, 1};
            v[1]++;
            return v;
        });
        if (hits.size() > 20000) hits.values().removeIf(v -> v[0] != minute);
        return w[1] <= perMinute;
    }

    private static void reject(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"message\":\"" + message + "\"}");
    }
}
