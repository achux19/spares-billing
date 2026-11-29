package com.sparesbilling.backend.website;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** The shop owner's inbox of enquiries sent from the website. */
@RestController
@RequestMapping("/api/website-enquiries")
@PreAuthorize("hasRole('OWNER')")
@RequiredArgsConstructor
public class WebsiteEnquiryController {

    private final WebsiteEnquiryService service;

    @GetMapping
    public Page<WebsiteEnquiryService.Row> list(@RequestParam(defaultValue = "ALL") String status,
                                                @RequestParam(defaultValue = "0") int page) {
        return service.list(status, page);
    }

    @GetMapping("/new-count")
    public Map<String, Long> newCount() {
        return Map.of("count", service.newCount());
    }

    @PutMapping("/{id}/done")
    public void done(@PathVariable Long id) {
        service.setStatus(id, "DONE");
    }

    @PutMapping("/{id}/reopen")
    public void reopen(@PathVariable Long id) {
        service.setStatus(id, "NEW");
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
