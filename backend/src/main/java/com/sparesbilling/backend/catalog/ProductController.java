package com.sparesbilling.backend.catalog;

import com.sparesbilling.backend.common.PageResponse;
import com.sparesbilling.backend.stock.StockMovementResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public PageResponse<ProductResponse> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(defaultValue = "false") boolean includeInactive,
            @RequestParam(defaultValue = "false") boolean lowStock,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        return productService.search(q, categoryId, brandId, includeInactive, lowStock, page, size, sort);
    }

    @GetMapping("/low-stock")
    public List<ProductResponse> lowStock() {
        return productService.lowStock();
    }

    @GetMapping("/check-part")
    public PartCheckResponse checkPart(@RequestParam String partNumber,
                                       @RequestParam(required = false) Long brandId,
                                       @RequestParam(required = false) Long excludeId) {
        return productService.checkPart(partNumber, brandId, excludeId);
    }

    /** The current price and up to two older ones (used by the billing screen). */
    @GetMapping("/{id}/prices")
    public List<ProductPriceService.Point> prices(@PathVariable Long id) {
        return productService.prices(id);
    }

    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Long id) {
        return productService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('OWNER')")
    public ProductResponse create(@Valid @RequestBody ProductRequest req) {
        return productService.create(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ProductResponse update(@PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        return productService.update(id, req);
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('OWNER')")
    public ProductResponse setActive(@PathVariable Long id, @RequestParam boolean value) {
        return productService.setActive(id, value);
    }

    @PostMapping("/{id}/stock-adjustments")
    @PreAuthorize("hasRole('OWNER')")
    public ProductResponse adjustStock(@PathVariable Long id,
                                       @Valid @RequestBody StockAdjustmentRequest req) {
        return productService.adjustStock(id, req);
    }

    @GetMapping("/{id}/stock-movements")
    public List<StockMovementResponse> movements(@PathVariable Long id) {
        return productService.movements(id);
    }
}