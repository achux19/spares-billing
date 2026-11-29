package com.sparesbilling.backend.website;

import com.sparesbilling.backend.tenant.TenantGuardListener;
import com.sparesbilling.backend.tenant.TenantOwned;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.TenantId;

import java.time.LocalDateTime;

@Entity
@Table(name = "shop_website")
@Getter
@Setter
@NoArgsConstructor
@EntityListeners(TenantGuardListener.class)
public class WebsiteSettings implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private boolean enabled = false;

    @Column(name = "show_price", nullable = false)
    private boolean showPrice = true;

    @Column(length = 15)
    private String whatsapp;

    @Column(length = 20)
    private String phone;

    @Column(nullable = false, length = 20)
    private String theme = "BLACK_YELLOW";

    @Column(name = "accent_color", length = 7)
    private String accentColor;

    @Column(length = 120)
    private String tagline;

    @Column(columnDefinition = "text")
    private String about;

    @Column(length = 200)
    private String hours;

    @Column(length = 120)
    private String email;

    @Column(name = "map_url", length = 500)
    private String mapUrl;

    @Column(name = "service_text", columnDefinition = "text")
    private String serviceText;

    @Column(name = "commitment_text", columnDefinition = "text")
    private String commitmentText;

    @Column(length = 300)
    private String notice;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @TenantId
    @Column(name = "shop_id", nullable = false, updatable = false)
    private Long shopId;
}
