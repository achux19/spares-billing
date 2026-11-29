package com.sparesbilling.backend.website;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** The shop owner's own website settings. (The public pages are in PublicController.) */
@RestController
@RequestMapping("/api/website-settings")
@RequiredArgsConstructor
@PreAuthorize("hasRole('OWNER')")
public class WebsiteSettingsController {

    private final WebsiteSettingsService service;

    @GetMapping
    public WebsiteSettingsResponse get() {
        return service.get();
    }

    @PutMapping
    public WebsiteSettingsResponse save(@Valid @RequestBody WebsiteSettingsRequest req) {
        return service.save(req);
    }
}
