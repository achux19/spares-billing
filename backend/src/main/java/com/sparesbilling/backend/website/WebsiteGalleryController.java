package com.sparesbilling.backend.website;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/** Website photos (not tied to a part), managed by the shop owner. Needs the "Customer website" module. */
@RestController
@RequestMapping("/api/website-gallery")
@PreAuthorize("hasRole('OWNER')")
@RequiredArgsConstructor
public class WebsiteGalleryController {

    private final WebsiteGalleryService service;

    @GetMapping
    public List<WebsiteGalleryService.Item> list(@RequestParam(defaultValue = "hose") String group) {
        return service.list(group);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WebsiteGalleryService.Item add(@RequestParam(defaultValue = "hose") String group,
                                          @RequestParam(required = false) String caption,
                                          @RequestParam("file") MultipartFile file) {
        return service.add(group, caption, file);
    }

    @PutMapping("/{id}")
    public void caption(@PathVariable Long id, @RequestBody Map<String, String> body) {
        service.caption(id, body.get("caption"));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/{id}/thumb")
    public org.springframework.http.ResponseEntity<byte[]> thumb(@PathVariable Long id) {
        return ProductImageController.jpeg(service.data(id, true));
    }
}
