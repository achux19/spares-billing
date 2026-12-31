package com.sparesbilling.backend.insights;

import com.sparesbilling.backend.insights.InsightsDtos.*;
import com.sparesbilling.backend.tenant.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

@Service
@RequiredArgsConstructor
public class InsightsService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final long TTL_MS = 60_000;          // results are kept for a minute: light on a small server

    private record Cached(long expires, Object value) {}
    private static final Map<String, Cached> CACHE = new ConcurrentHashMap<>();

    private final InsightsRepository repo;
    private final com.sparesbilling.backend.customer.CustomerRepository customers;

    @SuppressWarnings("unchecked")
    private <T> T cached(String key, boolean refresh, Supplier<T> load) {
        String k = TenantContext.requireShopId() + "|" + key;
        Cached c = CACHE.get(k);
        long now = System.currentTimeMillis();
        if (!refresh && c != null && c.expires() > now) return (T) c.value();
        T v = load.get();
        if (CACHE.size() > 200) CACHE.clear();
        CACHE.put(k, new Cached(now + TTL_MS, v));
        return v;
    }

    private static BigDecimal bd(Object o) {
        if (o == null) return BigDecimal.ZERO;
        return (o instanceof BigDecimal b ? b : new BigDecimal(o.toString())).setScale(2, RoundingMode.HALF_UP);
    }

    private static long lg(Object o) { return o == null ? 0 : ((Number) o).longValue(); }
    private static int in(Object o) { return o == null ? 0 : ((Number) o).intValue(); }
    private static LocalDate ld(Object o) {
        if (o == null) return null;
        return o instanceof Date d ? d.toLocalDate() : LocalDate.parse(o.toString().substring(0, 10));
    }

    // ---------------- customers ----------------

    @Transactional(readOnly = true)
    public CrmInsights crm(Integer inactiveDays, LocalDate from, LocalDate to, boolean refresh) {
        LocalDate today = LocalDate.now(ZONE);
        int days = inactiveDays == null ? 60 : Math.max(15, Math.min(365, inactiveDays));
        LocalDate f = from == null ? today.minusDays(90) : from;
        LocalDate t = to == null ? today : to;
        return cached("crm|" + days + "|" + f + "|" + t, refresh, () -> {
            LocalDate monthStart = today.withDayOfMonth(1);
            Object[] a = repo.ageingTotals(today);
            CrmKpis kpis = new CrmKpis(bd(a[0]), lg(a[1]), bd(repo.billedSince(monthStart)),
                    bd(repo.receivedSince(monthStart)), lg(repo.activeCustomersSince(today.minusDays(30))),
                    lg(repo.newCustomersSince(monthStart)));
            BigDecimal inBuckets = bd(a[2]).add(bd(a[3])).add(bd(a[4])).add(bd(a[5]));
            Ageing ageing = new Ageing(bd(a[2]), bd(a[3]), bd(a[4]), bd(a[5]),
                    bd(a[0]).subtract(inBuckets).max(BigDecimal.ZERO));

            List<OwingRow> owing = new ArrayList<>();
            for (Object[] r : repo.owing(today)) {
                BigDecimal total = bd(r[4]);
                BigDecimal limit = bd(r[3]);
                BigDecimal other = total.subtract(bd(r[10])).max(BigDecimal.ZERO);   // opening balance and anything not on a bill
                owing.add(new OwingRow(lg(r[0]), (String) r[1], (String) r[2], total, bd(r[5]), bd(r[6]), bd(r[7]),
                        bd(r[8]), other, in(r[9]), limit, limit.signum() > 0 && total.compareTo(limit) > 0));
            }
            List<InactiveRow> inactive = new ArrayList<>();
            for (Object[] r : repo.inactive(today, days)) {
                LocalDate last = ld(r[3]);
                inactive.add(new InactiveRow(lg(r[0]), (String) r[1], (String) r[2], last,
                        (int) java.time.temporal.ChronoUnit.DAYS.between(last, today), lg(r[4]), bd(r[5])));
            }
            List<TopCustomerRow> top = new ArrayList<>();
            for (Object[] r : repo.topCustomers(f, t)) {
                top.add(new TopCustomerRow(lg(r[0]), (String) r[1], lg(r[2]), bd(r[3]), bd(r[4])));
            }
            return new CrmInsights(kpis, ageing, owing, inactive, days, top, f, t);
        });
    }

    // ---------------- stock ----------------

    @Transactional(readOnly = true)
    public StockInsights stock(boolean refresh) {
        LocalDate today = LocalDate.now(ZONE);
        return cached("stock", refresh, () -> {
            Object[] totals = repo.stockTotals();
            Object[] deadTotals = repo.deadTotals(today);

            List<Object[]> lowRaw = repo.lowStock(today);
            List<LowRow> low = new ArrayList<>();
            for (Object[] r : lowRaw) {
                int stock = in(r[4]);
                int level = in(r[5]);
                long sold90 = lg(r[7]);
                double perDay = sold90 / 90.0;
                Integer cover = perDay > 0 ? (int) Math.floor(stock / perDay) : null;
                int target = (int) Math.max(Math.ceil(perDay * 30), level + 1);      // aim for about 30 days of stock
                low.add(new LowRow(lg(r[0]), (String) r[1], (String) r[2], (String) r[3], stock, level,
                        Boolean.TRUE.equals(r[6]), sold90, cover, Math.max(target - stock, 1), (String) r[8],
                        (String) r[9], (String) r[10], r[11] == null ? null : lg(r[11])));
            }
            long lowCount = low.size();
            if (low.size() > 100) low = low.subList(0, 100);

            List<DeadRow> dead = new ArrayList<>();
            for (Object[] r : repo.dead(today)) {
                dead.add(new DeadRow(lg(r[0]), (String) r[1], (String) r[2], (String) r[3], in(r[4]), bd(r[5]), ld(r[6])));
            }
            List<FastRow> fast = new ArrayList<>();
            for (Object[] r : repo.fast(today)) {
                fast.add(new FastRow(lg(r[0]), (String) r[1], (String) r[2], lg(r[3]), bd(r[4]), bd(r[5]), in(r[6])));
            }
            List<CategoryValue> cats = new ArrayList<>();
            for (Object[] r : repo.byCategory()) cats.add(new CategoryValue((String) r[0], lg(r[1]), bd(r[2])));

            StockKpis kpis = new StockKpis(lg(totals[0]), lg(totals[1]), lowCount, bd(totals[2]), bd(totals[3]),
                    lg(deadTotals[0]), bd(deadTotals[1]));
            return new StockInsights(kpis, low, dead, fast, cats);
        });
    }

    // ---------------- one customer ----------------

    @Transactional(readOnly = true)
    public CustomerProfile profile(Long customerId) {
        var c = customers.findById(customerId)
                .orElseThrow(() -> new com.sparesbilling.backend.common.NotFoundException("Customer not found"));
        LocalDate today = LocalDate.now(ZONE);
        Object[] st = repo.profileStats(customerId, today);
        Object[] money = repo.profileMoney(customerId);
        long bills = lg(st[0]);
        BigDecimal totalBilled = bd(st[1]);
        // same formula as the statement: opening + bills - returns (net of refunds) - payments
        BigDecimal balance = c.getOpeningBalance().add(totalBilled).subtract(bd(money[1])).subtract(bd(money[2]));
        Object avg = repo.avgDaysToPay(customerId);

        List<TopProduct> top = new ArrayList<>();
        for (Object[] r : repo.topProducts(customerId, today)) {
            top.add(new TopProduct(lg(r[0]), (String) r[1], (String) r[2], lg(r[3]), bd(r[4])));
        }
        List<BillRow> recent = new ArrayList<>();
        for (Object[] r : repo.recentBills(customerId)) {
            recent.add(new BillRow(lg(r[0]), (String) r[1], ld(r[2]), bd(r[3]), bd(r[4]).max(BigDecimal.ZERO), (String) r[5]));
        }
        List<PayRow> pays = new ArrayList<>();
        for (Object[] r : repo.recentPayments(customerId)) {
            pays.add(new PayRow(ld(r[0]), bd(r[1]), (String) r[2], (String) r[3]));
        }
        return new CustomerProfile(c.getId(), c.getName(), c.getPhone(), c.getGstin(), c.getAddress(),
                c.getCreditLimit(), c.getOpeningBalance(), balance, bills, totalBilled, bd(money[0]),
                bills == 0 ? BigDecimal.ZERO : totalBilled.divide(BigDecimal.valueOf(bills), 2, RoundingMode.HALF_UP),
                ld(st[2]), ld(st[3]), bd(st[4]), bd(st[5]), avg == null ? null : (int) Math.round(((Number) avg).doubleValue()),
                top, recent, pays);
    }
}
