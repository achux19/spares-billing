package com.sparesbilling.backend.insights;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class InsightsDtos {
    private InsightsDtos() {}

    // ----- customers (CRM) -----
    public record CrmKpis(BigDecimal totalDue, long customersOwing, BigDecimal billedThisMonth, BigDecimal receivedThisMonth,
                          long activeCustomers30, long newCustomersThisMonth) {}
    public record Ageing(BigDecimal d0to30, BigDecimal d31to60, BigDecimal d61to90, BigDecimal d90plus, BigDecimal other) {}
    public record OwingRow(Long customerId, String name, String phone, BigDecimal total, BigDecimal d0to30,
                           BigDecimal d31to60, BigDecimal d61to90, BigDecimal d90plus, BigDecimal other, int oldestDays,
                           BigDecimal creditLimit, boolean overLimit) {}
    public record InactiveRow(Long customerId, String name, String phone, LocalDate lastPurchase, int daysAgo,
                              long bills, BigDecimal totalSpend) {}
    public record TopCustomerRow(Long customerId, String name, long bills, BigDecimal sales, BigDecimal profit) {}
    public record CrmInsights(CrmKpis kpis, Ageing ageing, List<OwingRow> owing, List<InactiveRow> inactive,
                              int inactiveDays, List<TopCustomerRow> top, LocalDate from, LocalDate to) {}

    // ----- stock (IMS) -----
    public record StockKpis(long products, long outOfStock, long lowStock, BigDecimal valueAtCost,
                            BigDecimal valueAtSelling, long deadCount, BigDecimal deadValue) {}
    public record LowRow(Long productId, String partNumber, String name, String brand, int stock, int level,
                         boolean levelFromSales, long sold90, Integer daysCover, int suggestedQty, String rack,
                         String supplier, String supplierPhone, Long supplierId) {}
    public record DeadRow(Long productId, String partNumber, String name, String brand, int stock,
                          BigDecimal value, LocalDate lastSold) {}
    public record FastRow(Long productId, String partNumber, String name, long unitsSold, BigDecimal revenue,
                          BigDecimal profit, int stock) {}
    public record CategoryValue(String category, long products, BigDecimal valueAtCost) {}
    public record StockInsights(StockKpis kpis, List<LowRow> low, List<DeadRow> dead, List<FastRow> fast,
                                List<CategoryValue> byCategory) {}

    // ----- one customer -----
    public record TopProduct(Long productId, String partNumber, String name, long qty, BigDecimal amount) {}
    public record BillRow(Long id, String invoiceNo, LocalDate date, BigDecimal total, BigDecimal due, String status) {}
    public record PayRow(LocalDate date, BigDecimal amount, String method, String reference) {}
    public record CustomerProfile(Long id, String name, String phone, String gstin, String address,
                                  BigDecimal creditLimit, BigDecimal openingBalance, BigDecimal balance,
                                  long bills, BigDecimal totalBilled, BigDecimal returned, BigDecimal avgBill,
                                  LocalDate firstPurchase, LocalDate lastPurchase, BigDecimal billed12m,
                                  BigDecimal billsDue, Integer avgDaysToPay,
                                  List<TopProduct> topProducts, List<BillRow> recentBills, List<PayRow> recentPayments) {}
}
