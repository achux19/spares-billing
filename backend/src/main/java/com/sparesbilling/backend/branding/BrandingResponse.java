package com.sparesbilling.backend.branding;

import java.time.ZoneId;

public record BrandingResponse(String appName, boolean hasFavicon, boolean hasLogo, boolean hasSiteLogo, int logoHeightMm, int logoWidthMm, long version) {
    public static BrandingResponse from(Branding b) {
        return new BrandingResponse(b.getAppName(), b.getFaviconData() != null, b.getLogoData() != null, b.getSiteLogoData() != null, b.getLogoHeightMm(), b.getLogoWidthMm(),
                b.getUpdatedAt().atZone(ZoneId.systemDefault()).toInstant().toEpochMilli());
    }
}