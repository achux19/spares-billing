package com.sparesbilling.backend.website;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** The shop owner edits the website's wording. Needs the "Customer website" module (see FeatureInterceptor). */
@RestController
@RequestMapping("/api/website-content")
@PreAuthorize("hasRole('OWNER')")
@RequiredArgsConstructor
public class WebsiteContentController {

    private final WebsiteContentService service;

    @GetMapping
    public Map<String, String> get() {
        return service.all();
    }

    @PutMapping
    public Map<String, String> save(@RequestBody Map<String, String> values) {
        return service.save(values);
    }
}
