package com.sparesbilling.backend.website;

import com.sparesbilling.backend.common.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WebsiteDocumentService {

    private static final int MAX_BYTES = 3 * 1024 * 1024;
    private static final int MAX_DOCS = 10;

    private final WebsiteDocumentRepository repository;

    @Transactional(readOnly = true)
    public List<PublicDtos.Doc> list() {
        return repository.summaries().stream()
                .map(r -> new PublicDtos.Doc((Long) r[0], (String) r[1], Math.max(1, ((Number) r[2]).intValue() / 1024)))
                .toList();
    }

    @Transactional
    public PublicDtos.Doc add(String title, MultipartFile file) {
        if (title == null || title.isBlank()) throw new IllegalArgumentException("Give the document a title");
        if (title.trim().length() > 120) throw new IllegalArgumentException("Title is too long");
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose a PDF file");
        if (file.getSize() > MAX_BYTES) throw new IllegalArgumentException("PDF must be 3 MB or smaller");
        if (repository.count() >= MAX_DOCS) throw new IllegalArgumentException("You can share at most " + MAX_DOCS + " documents. Delete one first");
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the file");
        }
        if (data.length < 5 || data[0] != '%' || data[1] != 'P' || data[2] != 'D' || data[3] != 'F') {
            throw new IllegalArgumentException("Only PDF files are allowed");
        }
        WebsiteDocument d = new WebsiteDocument();
        d.setTitle(title.trim());
        d.setData(data);
        d.setSizeBytes(data.length);
        repository.save(d);
        return new PublicDtos.Doc(d.getId(), d.getTitle(), Math.max(1, data.length / 1024));
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(repository.findById(id).orElseThrow(() -> new NotFoundException("Document not found")));
    }

    @Transactional(readOnly = true)
    public byte[] data(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Document not found")).getData();
    }
}
