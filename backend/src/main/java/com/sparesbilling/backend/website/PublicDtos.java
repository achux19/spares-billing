package com.sparesbilling.backend.website;

import java.math.BigDecimal;

/** Everything here is meant for the public. Nothing about cost, supplier, discount, rack or exact stock. */
public final class PublicDtos {
    private PublicDtos() {}

    public record Site(String shopName, String address, String pincode, String phone, String whatsapp,
                       String theme, String accentColor, String tagline, String about, String hours,
                       boolean showPrice, boolean hasLogo, boolean hasFavicon,
                       String email, String mapUrl, String serviceText, String commitmentText, String notice) {}

    public record Doc(Long id, String title, int sizeKb) {}

    /** imageIds: photo ids, main photo first (empty = show the placeholder). price is null when the shop chose "ask for price". */
    public record Product(Long id, String partNumber, String name, String brand, String category,
                          String vehicleCompatibility, String unit, BigDecimal price, boolean inStock,
                          java.util.List<Long> imageIds) {}

    public record Option(Long id, String name) {}

    public record Page(java.util.List<Product> content, int page, int size, long totalElements, int totalPages) {}
}
