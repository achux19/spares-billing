package com.sparesbilling.backend.website;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Open to everyone (no login). The shop comes from the web address, see PublicSiteFilter. Read-only. */
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicController {

    private final PublicSiteService service;
    private final WebsiteEnquiryService enquiryService;
    private final WebsiteDocumentService documentService;
    private final SeoService seoService;

    @GetMapping("/site")
    public PublicDtos.Site site() {
        return service.site();
    }

    /** The shop's logo for the website header (the same picture used on printed bills). */
    @GetMapping("/logo")
    public org.springframework.http.ResponseEntity<byte[]> logo() {
        return service.logo()
                .map(l -> org.springframework.http.ResponseEntity.ok()
                        .contentType(org.springframework.http.MediaType.parseMediaType(l.type()))
                        .cacheControl(org.springframework.http.CacheControl.maxAge(java.time.Duration.ofHours(1)).cachePublic())
                        .body(l.data()))
                .orElseGet(() -> org.springframework.http.ResponseEntity.notFound().build());
    }

    @GetMapping("/gallery")
    public List<PublicDtos.GalleryItem> gallery(@RequestParam(defaultValue = "hose") String group) {
        return service.gallery(group);
    }

    @GetMapping("/gallery/{id}")
    public org.springframework.http.ResponseEntity<byte[]> galleryImage(@PathVariable Long id,
                                                                         @RequestParam(defaultValue = "full") String size) {
        return org.springframework.http.ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.IMAGE_JPEG)
                .cacheControl(org.springframework.http.CacheControl.maxAge(java.time.Duration.ofDays(1)).cachePublic())
                .body(service.galleryImage(id, "thumb".equals(size)));
    }

    @GetMapping("/hero")
    public org.springframework.http.ResponseEntity<byte[]> hero() {
        return service.hero()
                .map(l -> org.springframework.http.ResponseEntity.ok()
                        .contentType(org.springframework.http.MediaType.parseMediaType(l.type()))
                        .cacheControl(org.springframework.http.CacheControl.maxAge(java.time.Duration.ofHours(1)).cachePublic())
                        .body(l.data()))
                .orElseGet(() -> org.springframework.http.ResponseEntity.notFound().build());
    }

    @GetMapping("/favicon")
    public org.springframework.http.ResponseEntity<byte[]> favicon() {
        return service.favicon()
                .map(l -> org.springframework.http.ResponseEntity.ok()
                        .contentType(org.springframework.http.MediaType.parseMediaType(l.type()))
                        .cacheControl(org.springframework.http.CacheControl.maxAge(java.time.Duration.ofHours(1)).cachePublic())
                        .body(l.data()))
                .orElseGet(() -> org.springframework.http.ResponseEntity.notFound().build());
    }

    @GetMapping("/products")
    public PublicDtos.Page products(@RequestParam(required = false) String q,
                                    @RequestParam(required = false) Long categoryId,
                                    @RequestParam(required = false) Long brandId,
                                    @RequestParam(defaultValue = "name") String sort,
                                    @RequestParam(defaultValue = "0") int page,
                                    @RequestParam(defaultValue = "24") int size) {
        return service.products(q, categoryId, brandId, sort, page, size);
    }

    @GetMapping("/products/{id}")
    public PublicDtos.Product product(@PathVariable Long id) {
        return service.product(id);
    }

    /** A part photo. size=thumb (small, for lists) or full. The id never changes its picture, so it can be cached. */
    @GetMapping("/images/{id}")
    public org.springframework.http.ResponseEntity<byte[]> image(@PathVariable Long id,
                                                                  @RequestParam(defaultValue = "full") String size) {
        byte[] data = service.image(id, "thumb".equals(size));
        return org.springframework.http.ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.IMAGE_JPEG)
                .cacheControl(org.springframework.http.CacheControl.maxAge(java.time.Duration.ofDays(7)).cachePublic())
                .body(data);
    }

    /** The contact form. The only write the public door allows (see PublicSiteFilter for its strict limit). */
    @PostMapping("/enquiries")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    public void enquire(@jakarta.validation.Valid @RequestBody WebsiteEnquiryService.PublicRequest req) {
        service.requireLive();
        enquiryService.submit(req);
    }

    @GetMapping("/documents")
    public List<PublicDtos.Doc> documents() {
        service.requireLive();
        return documentService.list();
    }

    @GetMapping("/documents/{id}")
    public org.springframework.http.ResponseEntity<byte[]> document(@PathVariable Long id) {
        service.requireLive();
        return org.springframework.http.ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                .header("Content-Security-Policy", "sandbox")
                .header("Content-Disposition", "inline; filename=\"document-" + id + ".pdf\"")
                .cacheControl(org.springframework.http.CacheControl.maxAge(java.time.Duration.ofHours(1)).cachePublic())
                .body(documentService.data(id));
    }

    @GetMapping(value = "/sitemap.xml", produces = "application/xml")
    public String sitemap() {
        return seoService.sitemap();
    }

    @GetMapping(value = "/robots.txt", produces = "text/plain")
    public String robots() {
        return seoService.robots();
    }

    /** Used by the web server (Caddy) before issuing an HTTPS certificate. 200 = yes, 404 = no. */
    @GetMapping("/tls-check")
    public org.springframework.http.ResponseEntity<Void> tlsCheck(@RequestParam(required = false) String domain) {
        return seoService.domainIsLiveSite(domain)
                ? org.springframework.http.ResponseEntity.ok().build()
                : org.springframework.http.ResponseEntity.notFound().build();
    }

    @GetMapping("/categories")
    public List<PublicDtos.Category> categories() {
        return service.categories();
    }

    @GetMapping("/brands")
    public List<PublicDtos.Option> brands() {
        return service.brands();
    }
}
