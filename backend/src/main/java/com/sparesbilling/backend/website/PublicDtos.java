package com.sparesbilling.backend.website;

import java.math.BigDecimal;

/** Everything here is meant for the public. Nothing about cost, supplier, discount, rack or exact stock. */
public final class PublicDtos {
    private PublicDtos() {}

    public record Site(String shopName, String address, String pincode, String phone, String whatsapp,
                       String theme, String accentColor, String tagline, String about, String hours,
                       boolean showPrice, boolean hasLogo, boolean hasFavicon, boolean hasHero,
                       String email, String mapUrl, String serviceText, String commitmentText, String notice,
                       java.util.Map<String, String> content) {}

    public record GalleryItem(Long id, String caption) {}

    public record Doc(Long id, String title, int sizeKb) {}

    /** imageIds: photo ids, main photo first (empty = show the placeholder). price is null when the shop chose "ask for price". */
    public record Product(Long id, String partNumber, String name, String brand, String category,
                          String vehicleCompatibility, String unit, BigDecimal price, boolean inStock,
                          java.util.List<Long> imageIds) {}

    public record Option(Long id, String name) {}

    /** A category with one photo of a part in it (imageId null = no photo yet). */
    public record Category(Long id, String name, Long imageId) {}

    public record Page(java.util.List<Product> content, int page, int size, long totalElements, int totalPages) {}
}
