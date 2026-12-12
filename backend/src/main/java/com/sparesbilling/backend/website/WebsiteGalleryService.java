package com.sparesbilling.backend.website;

import com.sparesbilling.backend.common.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class WebsiteGalleryService {

    private static final long MAX_UPLOAD_BYTES = 10L * 1024 * 1024;
    private static final Pattern GROUP = Pattern.compile("^[a-z]{2,20}$");

    private final WebsiteGalleryRepository repository;
    private final ProductImageRepository productImageRepository;
    private final WebsiteSettingsRepository settingsRepository;

    @Value("${app.images.max-gallery:30}")
    private int maxPerGroup;

    @Value("${app.images.max-shop-mb:200}")
    private long maxShopMb;

    public record Item(Long id, String caption, int sizeKb) {}

    private static String group(String g) {
        String x = g == null || g.isBlank() ? "hose" : g.trim().toLowerCase();
        if (!GROUP.matcher(x).matches()) throw new IllegalArgumentException("Invalid photo group");
        return x;
    }

    @Transactional(readOnly = true)
    public List<Item> list(String group) {
        List<Item> out = new ArrayList<>();
        for (Object[] r : repository.infoFor(group(group))) {
            out.add(new Item((Long) r[0], (String) r[1], Math.max(1, ((Number) r[2]).intValue() / 1024)));
        }
        return out;
    }

    @Transactional
    public Item add(String group, String caption, MultipartFile file) {
        String g = group(group);
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Choose a photo first");
        if (file.getSize() > MAX_UPLOAD_BYTES) throw new IllegalArgumentException("Photo is over 10 MB. Please choose a smaller one");
        if (repository.countByGroupName(g) >= maxPerGroup) throw new IllegalArgumentException("At most " + maxPerGroup + " photos here. Delete one first");
        byte[] raw;
        try {
            raw = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the file");
        }
        ImageCompressor.Result r = ImageCompressor.compress(raw);
        int size = r.full().length + r.thumb().length;
        if (repository.totalBytes() + productImageRepository.totalBytes() + size > maxShopMb * 1024 * 1024) {
            throw new IllegalArgumentException("Photo storage for this shop is full (" + maxShopMb + " MB). Delete some photos");
        }
        WebsiteGallery img = new WebsiteGallery();
        img.setGroupName(g);
        img.setCaption(clean(caption));
        img.setSortOrder(repository.maxSort(g) + 1);
        img.setFullData(r.full());
        img.setThumbData(r.thumb());
        img.setSizeBytes(size);
        repository.save(img);
        return new Item(img.getId(), img.getCaption(), Math.max(1, size / 1024));
    }

    @Transactional
    public void caption(Long id, String caption) {
        find(id).setCaption(clean(caption));
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(find(id));
    }

    @Transactional(readOnly = true)
    public byte[] data(Long id, boolean thumb) {
        WebsiteGallery g = find(id);
        return thumb ? g.getThumbData() : g.getFullData();
    }

    /** The public door: only when this shop's website is switched on. */
    @Transactional(readOnly = true)
    public List<Item> publicList(String group) {
        requireLive();
        return list(group);
    }

    @Transactional(readOnly = true)
    public byte[] publicData(Long id, boolean thumb) {
        requireLive();
        return data(id, thumb);
    }

    private void requireLive() {
        settingsRepository.findFirstByOrderByIdAsc().filter(WebsiteSettings::isEnabled)
                .orElseThrow(() -> new NotFoundException("Website not found"));
    }

    private WebsiteGallery find(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Photo not found"));
    }

    private static String clean(String c) {
        if (c == null) return null;
        String x = c.strip();
        if (x.isEmpty()) return null;
        return x.length() > 200 ? x.substring(0, 200) : x;
    }
}
