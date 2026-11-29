package com.sparesbilling.backend.website;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.List;

/** Part photos, managed by the shop owner. Needs the "Customer website" module (see FeatureInterceptor). */
@RestController
@RequestMapping("/api/product-images")
@PreAuthorize("hasRole('OWNER')")
@RequiredArgsConstructor
public class ProductImageController {

    private final ProductImageService service;

    @GetMapping
    public List<ProductImageService.Info> list(@RequestParam Long productId) {
        return service.list(productId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductImageService.Added add(@RequestParam Long productId, @RequestParam("file") MultipartFile file) {
        return service.add(productId, file);
    }

    @PostMapping("/by-part")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductImageService.Added addByPart(@RequestParam String partNumber, @RequestParam("file") MultipartFile file) {
        return service.addByPartNumber(partNumber, file);
    }

    @PutMapping("/{id}/main")
    public void makeMain(@PathVariable Long id) {
        service.makeMain(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/{id}/thumb")
    public ResponseEntity<byte[]> thumb(@PathVariable Long id) {
        return jpeg(service.data(id, true));
    }

    static ResponseEntity<byte[]> jpeg(byte[] data) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate()).body(data);
    }
}
