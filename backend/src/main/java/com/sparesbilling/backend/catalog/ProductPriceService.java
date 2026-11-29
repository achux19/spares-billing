package com.sparesbilling.backend.catalog;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Remembers the prices a part has had. Billing offers the current price and the last two older ones, so a shop
 * that still has stock bought at an older MRP can sell it without editing the product back and forth.
 */
@Service
@RequiredArgsConstructor
public class ProductPriceService {

    public static final int OFFERED = 3;

    private final ProductPriceRepository repository;

    /** id is null for the current price (it is always used when the bill does not name another). */
    public record Point(Long id, BigDecimal mrp, BigDecimal sellingPrice, boolean current) {}

    /**
     * Call after a part is created or edited. The list is kept by MRP: a new entry is added only when the MRP changed.
     * If only the selling price changed, the newest entry takes the new selling price. Nothing else adds entries.
     */
    @Transactional
    public void record(Product p) {
        var last = repository.findFirstByProductIdOrderByIdDesc(p.getId());
        if (last.isPresent()) {
            ProductPrice l = last.get();
            if (l.getMrp().compareTo(p.getMrp()) == 0) {
                if (l.getSellingPrice().compareTo(p.getSellingPrice()) != 0) l.setSellingPrice(p.getSellingPrice());
                return;
            }
        }
        ProductPrice row = new ProductPrice();
        row.setProductId(p.getId());
        row.setMrp(p.getMrp());
        row.setSellingPrice(p.getSellingPrice());
        repository.save(row);
    }

    /** Current MRP first, then older DIFFERENT MRPs, newest first, three in all. */
    @Transactional(readOnly = true)
    public List<Point> points(Product p) {
        List<Point> out = new ArrayList<>();
        out.add(new Point(null, p.getMrp(), p.getSellingPrice(), true));
        for (ProductPrice h : repository.findTop30ByProductIdOrderByIdDesc(p.getId())) {
            if (out.size() >= OFFERED) break;
            boolean seen = out.stream().anyMatch(x -> x.mrp().compareTo(h.getMrp()) == 0);
            if (!seen) out.add(new Point(h.getId(), h.getMrp(), h.getSellingPrice(), false));
        }
        return out;
    }

    /** The selling price for a bill line that chose an older price. Only the offered older prices are accepted. */
    @Transactional(readOnly = true)
    public BigDecimal resolve(Product p, Long priceId) {
        return points(p).stream().filter(x -> !x.current() && priceId.equals(x.id())).findFirst()
                .map(Point::sellingPrice)
                .orElseThrow(() -> new IllegalArgumentException("The chosen price for " + p.getPartNumber()
                        + " is no longer available. Remove the line and add the part again"));
    }
}
