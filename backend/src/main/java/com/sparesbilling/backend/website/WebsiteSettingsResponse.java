package com.sparesbilling.backend.website;

public record WebsiteSettingsResponse(
        boolean enabled, boolean showPrice, String whatsapp, String phone,
        String theme, String accentColor, String tagline, String about, String hours,
        String email, String mapUrl, String serviceText, String commitmentText, String notice, String siteUrl
) {
    public static WebsiteSettingsResponse from(WebsiteSettings w, String siteUrl) {
        return new WebsiteSettingsResponse(w.isEnabled(), w.isShowPrice(), w.getWhatsapp(), w.getPhone(),
                w.getTheme(), w.getAccentColor(), w.getTagline(), w.getAbout(), w.getHours(),
                w.getEmail(), w.getMapUrl(), w.getServiceText(), w.getCommitmentText(), w.getNotice(), siteUrl);
    }

    /** What a shop that has never saved anything sees: website off. */
    public static WebsiteSettingsResponse defaults(String siteUrl) {
        return new WebsiteSettingsResponse(false, true, null, null, "BLACK_YELLOW", null, null, null, null, null, null, null, null, null, siteUrl);
    }
}
