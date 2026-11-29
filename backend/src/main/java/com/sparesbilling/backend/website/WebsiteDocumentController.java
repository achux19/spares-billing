package com.sparesbilling.backend.website;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** The owner manages the PDFs shown on the website's Documents page. */
@RestController
@RequestMapping("/api/website-documents")
@PreAuthorize("hasRole('OWNER')")
@RequiredArgsConstructor
public class WebsiteDocumentController {

    private final WebsiteDocumentService service;

    @GetMapping
    public List<PublicDtos.Doc> list() {
        return service.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PublicDtos.Doc add(@RequestParam String title, @RequestParam("file") MultipartFile file) {
        return service.add(title, file);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
