package com.sparesbilling.backend.website;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record WebsiteSettingsRequest(
        boolean enabled,
        boolean showPrice,
        @Pattern(regexp = "^[0-9]{8,15}$", message = "WhatsApp number: digits only with country code, e.g. 919876543210") String whatsapp,
        @Size(max = 20) String phone,
        @Pattern(regexp = "BLACK_YELLOW|WHITE_YELLOW|YELLOW", message = "Unknown theme") String theme,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Accent colour must look like #F5B700") String accentColor,
        @Size(max = 120) String tagline,
        @Size(max = 2000) String about,
        @Size(max = 200) String hours,
        @Size(max = 120) @Pattern(regexp = "^$|^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", message = "Email address looks wrong") String email,
        @Size(max = 500) @Pattern(regexp = "^$|^https://.*", message = "Map link must start with https://") String mapUrl,
        @Size(max = 2000) String serviceText,
        @Size(max = 2000) String commitmentText,
        @Size(max = 300) String notice
) {}
