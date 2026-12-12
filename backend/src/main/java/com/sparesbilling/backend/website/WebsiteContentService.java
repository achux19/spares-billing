package com.sparesbilling.backend.website;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/** The shop's own wording for the website. Only keys the shop has changed are stored. */
@Service
@RequiredArgsConstructor
public class WebsiteContentService {

    private static final Pattern KEY = Pattern.compile("^[a-zA-Z0-9]+(\\.[a-zA-Z0-9]+){0,4}$");
    private static final int MAX_KEYS = 400;
    private static final int MAX_VALUE = 4000;

    private final WebsiteContentRepository repository;

    @Transactional(readOnly = true)
    public Map<String, String> all() {
        Map<String, String> out = new LinkedHashMap<>();
        for (WebsiteContent c : repository.findAll()) out.put(c.getContentKey(), c.getContentValue());
        return out;
    }

    /** A blank value removes the key, so the website goes back to the default text. */
    @Transactional
    public Map<String, String> save(Map<String, String> values) {
        if (values == null) throw new IllegalArgumentException("Nothing to save");
        for (Map.Entry<String, String> e : values.entrySet()) {
            String key = e.getKey() == null ? "" : e.getKey().trim();
            if (key.length() > 80 || !KEY.matcher(key).matches()) throw new IllegalArgumentException("Invalid content key: " + e.getKey());
            String value = e.getValue() == null ? "" : e.getValue().strip();
            if (value.length() > MAX_VALUE) throw new IllegalArgumentException("Text for '" + key + "' is too long (max " + MAX_VALUE + " letters)");
            var existing = repository.findByContentKey(key);
            if (value.isEmpty()) {
                existing.ifPresent(repository::delete);
            } else if (existing.isPresent()) {
                existing.get().setContentValue(value);
                existing.get().setUpdatedAt(LocalDateTime.now());
            } else {
                if (repository.count() >= MAX_KEYS) throw new IllegalArgumentException("Too many edited texts");
                WebsiteContent c = new WebsiteContent();
                c.setContentKey(key);
                c.setContentValue(value);
                repository.save(c);
            }
        }
        return all();
    }
}
