package com.sparesbilling.backend.insights;

import com.sparesbilling.backend.insights.InsightsDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

/** Customer (CRM) and stock (IMS) dashboards. Owner only: they show cost and profit. */
@RestController
@RequestMapping("/api/insights")
@RequiredArgsConstructor
@PreAuthorize("hasRole('OWNER')")
public class InsightsController {

    private final InsightsService service;

    @GetMapping("/customers")
    public CrmInsights customers(
            @RequestParam(required = false) Integer inactiveDays,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "false") boolean refresh) {
        return service.crm(inactiveDays, from, to, refresh);
    }

    @GetMapping("/customers/{id}/profile")
    public CustomerProfile profile(@PathVariable Long id) {
        return service.profile(id);
    }

    @GetMapping("/stock")
    public StockInsights stock(@RequestParam(defaultValue = "false") boolean refresh) {
        return service.stock(refresh);
    }
}
