package com.sparesbilling.backend.website;

import com.sparesbilling.backend.common.NotFoundException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class WebsiteEnquiryService {

    /** What the public contact form sends. "website" is a hidden trap field: people leave it empty, bots fill it. */
    public record PublicRequest(
            @NotBlank @Size(max = 80) String name,
            @NotBlank @Pattern(regexp = "^[0-9+()\\- ]{8,20}$", message = "Enter a valid phone number") String phone,
            @Size(max = 120) @Pattern(regexp = "^$|^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message = "Email address looks wrong") String email,
            @Size(max = 120) String product,
            @Size(max = 60) String partNumber,
            @Size(max = 20) String quantity,
            @NotBlank @Size(max = 1000) String message,
            @Size(max = 200) String website) {}

    public record Row(Long id, String name, String phone, String email, String product, String partNumber,
                      String quantity, String message, String status, LocalDateTime createdAt) {
        static Row of(WebsiteEnquiry e) {
            return new Row(e.getId(), e.getName(), e.getPhone(), e.getEmail(), e.getProduct(), e.getPartNumber(),
                    e.getQuantity(), e.getMessage(), e.getStatus(), e.getCreatedAt());
        }
    }

    private final WebsiteEnquiryRepository repository;

    @Value("${app.public-site.max-enquiries-per-day:200}")
    private int maxPerDay;

    @Transactional
    public void submit(PublicRequest r) {
        if (r.website() != null && !r.website().isBlank()) return;      // a bot: pretend it worked, store nothing
        if (repository.countByCreatedAtAfter(LocalDateTime.now().minusDays(1)) >= maxPerDay) {
            throw new IllegalArgumentException("This shop cannot take more enquiries right now. Please call or WhatsApp");
        }
        WebsiteEnquiry e = new WebsiteEnquiry();
        e.setName(r.name().trim());
        e.setPhone(r.phone().trim());
        e.setEmail(clean(r.email()));
        e.setProduct(clean(r.product()));
        e.setPartNumber(clean(r.partNumber()));
        e.setQuantity(clean(r.quantity()));
        e.setMessage(r.message().trim());
        repository.save(e);
    }

    @Transactional(readOnly = true)
    public Page<Row> list(String status, int page) {
        PageRequest pr = PageRequest.of(Math.max(page, 0), 20);
        Page<WebsiteEnquiry> p = "NEW".equals(status) || "DONE".equals(status)
                ? repository.findByStatusOrderByIdDesc(status, pr) : repository.findAllByOrderByIdDesc(pr);
        return p.map(Row::of);
    }

    @Transactional(readOnly = true)
    public long newCount() {
        return repository.countByStatus("NEW");
    }

    @Transactional
    public void setStatus(Long id, String status) {
        repository.findById(id).orElseThrow(() -> new NotFoundException("Enquiry not found")).setStatus(status);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(repository.findById(id).orElseThrow(() -> new NotFoundException("Enquiry not found")));
    }

    private static String clean(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
