package com.sparesbilling.backend.insights;

import com.sparesbilling.backend.tenant.TenantContext;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;

/** Read-only summary queries. Every query is limited to the current shop and returns a bounded number of rows. */
@Repository
public class InsightsRepository {

    @PersistenceContext
    private EntityManager em;

    @SuppressWarnings("unchecked")
    private List<Object[]> rows(String sql, Map<String, Object> params) {
        Query q = em.createNativeQuery(sql);
        params.forEach(q::setParameter);
        q.setParameter("shopId", TenantContext.requireShopId());
        return q.getResultList();
    }

    private Object scalar(String sql, Map<String, Object> params) {
        Query q = em.createNativeQuery(sql);
        params.forEach(q::setParameter);
        q.setParameter("shopId", TenantContext.requireShopId());
        return q.getSingleResult();
    }

    // ---------------- customers ----------------

    /** Each customer's balance, worked out exactly as the statement and the Dues report do it. */
    private static final String BAL_CTE = """
            WITH bal AS (
              SELECT c.id AS customer_id,
                     c.opening_balance
                     + COALESCE((SELECT SUM(i.grand_total) FROM invoices i
                                 WHERE i.shop_id = :shopId AND i.customer_id = c.id AND i.status = 'ACTIVE'), 0)
                     - COALESCE((SELECT SUM(n.grand_total - n.refund_amount) FROM credit_notes n
                                 WHERE n.shop_id = :shopId AND n.customer_id = c.id), 0)
                     - COALESCE((SELECT SUM(p.amount) FROM payments p
                                 WHERE p.shop_id = :shopId AND p.customer_id = c.id AND p.status = 'ACTIVE'), 0) AS balance
              FROM customers c WHERE c.shop_id = :shopId)
            """;

    private static final String BILL_DUES = """
            SELECT i.customer_id, i.grand_total - i.credited_amount - i.paid_amount AS due,
                   CAST(:today AS date) - i.invoice_date AS age
            FROM invoices i
            WHERE i.shop_id = :shopId AND i.status = 'ACTIVE' AND i.customer_id IS NOT NULL
              AND i.grand_total - i.credited_amount - i.paid_amount > 0
            """;

    /** total owed (all balances above 0), customers owing, then the age buckets of the unpaid bills of those customers. */
    public Object[] ageingTotals(java.time.LocalDate today) {
        return (Object[]) scalar(BAL_CTE + """
                SELECT (SELECT COALESCE(SUM(balance), 0) FROM bal WHERE balance > 0),
                       (SELECT COUNT(*) FROM bal WHERE balance > 0),
                       COALESCE(SUM(d.due) FILTER (WHERE d.age <= 30), 0),
                       COALESCE(SUM(d.due) FILTER (WHERE d.age BETWEEN 31 AND 60), 0),
                       COALESCE(SUM(d.due) FILTER (WHERE d.age BETWEEN 61 AND 90), 0),
                       COALESCE(SUM(d.due) FILTER (WHERE d.age > 90), 0)
                FROM (""" + BILL_DUES + """
                     ) d JOIN bal ON bal.customer_id = d.customer_id AND bal.balance > 0
                """, Map.of("today", today));
    }

    public List<Object[]> owing(java.time.LocalDate today) {
        return rows(BAL_CTE + """
                SELECT c.id, c.name, c.phone, c.credit_limit, b.balance,
                       COALESCE(d.d0, 0), COALESCE(d.d31, 0), COALESCE(d.d61, 0), COALESCE(d.d90, 0),
                       COALESCE(d.oldest, 0), COALESCE(d.bills_due, 0)
                FROM bal b
                JOIN customers c ON c.id = b.customer_id
                LEFT JOIN (SELECT x.customer_id, SUM(x.due) AS bills_due,
                                  SUM(x.due) FILTER (WHERE x.age <= 30) AS d0,
                                  SUM(x.due) FILTER (WHERE x.age BETWEEN 31 AND 60) AS d31,
                                  SUM(x.due) FILTER (WHERE x.age BETWEEN 61 AND 90) AS d61,
                                  SUM(x.due) FILTER (WHERE x.age > 90) AS d90,
                                  MAX(x.age) AS oldest
                           FROM (""" + BILL_DUES + """
                                ) x GROUP BY x.customer_id) d ON d.customer_id = b.customer_id
                WHERE b.balance > 0
                ORDER BY b.balance DESC
                LIMIT 100
                """, Map.of("today", today));
    }

    public List<Object[]> inactive(java.time.LocalDate today, int days) {
        return rows("""
                SELECT c.id, c.name, c.phone, MAX(i.invoice_date), COUNT(*), SUM(i.grand_total)
                FROM customers c
                JOIN invoices i ON i.customer_id = c.id AND i.shop_id = :shopId AND i.status = 'ACTIVE'
                WHERE c.shop_id = :shopId
                GROUP BY c.id, c.name, c.phone
                HAVING MAX(i.invoice_date) < CAST(:today AS date) - CAST(:days AS integer)
                ORDER BY SUM(i.grand_total) DESC
                LIMIT 100
                """, Map.of("today", today, "days", days));
    }

    /** Sales and profit after taking off returns (credit notes) made in the same period. */
    public List<Object[]> topCustomers(java.time.LocalDate from, java.time.LocalDate to) {
        return rows("""
                SELECT c.id, c.name, s.bills, s.sales - COALESCE(r.ret_sales, 0), COALESCE(p.profit, 0) - COALESCE(r.ret_profit, 0)
                FROM (SELECT customer_id, COUNT(*) AS bills, SUM(grand_total) AS sales
                      FROM invoices
                      WHERE shop_id = :shopId AND status = 'ACTIVE' AND customer_id IS NOT NULL
                        AND invoice_date BETWEEN :fromDate AND :toDate
                      GROUP BY customer_id) s
                JOIN customers c ON c.id = s.customer_id
                LEFT JOIN (SELECT i.customer_id, SUM(ii.taxable_amount - ii.cost_price * ii.quantity) AS profit
                           FROM invoices i JOIN invoice_items ii ON ii.invoice_id = i.id
                           WHERE i.shop_id = :shopId AND i.status = 'ACTIVE' AND i.customer_id IS NOT NULL
                             AND i.invoice_date BETWEEN :fromDate AND :toDate
                           GROUP BY i.customer_id) p ON p.customer_id = c.id
                LEFT JOIN (SELECT n.customer_id, SUM(n.grand_total) AS ret_sales,
                                  SUM((SELECT SUM(ci.taxable_amount - ci.cost_price * ci.quantity)
                                       FROM credit_note_items ci WHERE ci.credit_note_id = n.id)) AS ret_profit
                           FROM credit_notes n
                           WHERE n.shop_id = :shopId AND n.customer_id IS NOT NULL
                             AND n.credit_note_date BETWEEN :fromDate AND :toDate
                           GROUP BY n.customer_id) r ON r.customer_id = c.id
                ORDER BY 4 DESC
                LIMIT 20
                """, Map.of("fromDate", from, "toDate", to));
    }

    public Object billedSince(java.time.LocalDate from) {
        return scalar("SELECT COALESCE(SUM(grand_total), 0) FROM invoices WHERE shop_id = :shopId AND status = 'ACTIVE' "
                + "AND invoice_date >= :fromDate", Map.of("fromDate", from));
    }

    public Object receivedSince(java.time.LocalDate from) {
        return scalar("SELECT COALESCE(SUM(amount), 0) FROM payments WHERE shop_id = :shopId AND status = 'ACTIVE' "
                + "AND payment_date >= :fromDate", Map.of("fromDate", from));
    }

    public Object activeCustomersSince(java.time.LocalDate from) {
        return scalar("SELECT COUNT(DISTINCT customer_id) FROM invoices WHERE shop_id = :shopId AND status = 'ACTIVE' "
                + "AND customer_id IS NOT NULL AND invoice_date >= :fromDate", Map.of("fromDate", from));
    }

    public Object newCustomersSince(java.time.LocalDate from) {
        return scalar("SELECT COUNT(*) FROM customers WHERE shop_id = :shopId AND created_at >= CAST(:fromDate AS date)",
                Map.of("fromDate", from));
    }

    // ---------------- stock ----------------

    public Object[] stockTotals() {
        return (Object[]) scalar("""
                SELECT COUNT(*), COUNT(*) FILTER (WHERE stock_qty <= 0),
                       COALESCE(SUM(GREATEST(stock_qty, 0) * purchase_price), 0),
                       COALESCE(SUM(GREATEST(stock_qty, 0) * selling_price), 0)
                FROM products WHERE shop_id = :shopId AND active
                """, Map.of());
    }

    /** Units, sales and profit per product in the last 90 days, after taking off returns. */
    private static final String SOLD_90 = """
            WITH s0 AS (
              SELECT ii.product_id, SUM(ii.quantity) AS qty, SUM(ii.taxable_amount) AS revenue,
                     SUM(ii.taxable_amount - ii.cost_price * ii.quantity) AS profit
              FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
              WHERE i.shop_id = :shopId AND i.status = 'ACTIVE' AND i.invoice_date >= CAST(:today AS date) - 90
              GROUP BY ii.product_id),
            r0 AS (
              SELECT ci.product_id, SUM(ci.quantity) AS qty, SUM(ci.taxable_amount) AS revenue,
                     SUM(ci.taxable_amount - ci.cost_price * ci.quantity) AS profit
              FROM credit_note_items ci JOIN credit_notes n ON n.id = ci.credit_note_id
              WHERE n.shop_id = :shopId AND n.credit_note_date >= CAST(:today AS date) - 90
              GROUP BY ci.product_id),
            sold AS (
              SELECT s0.product_id, GREATEST(s0.qty - COALESCE(r0.qty, 0), 0) AS qty,
                     s0.revenue - COALESCE(r0.revenue, 0) AS revenue, s0.profit - COALESCE(r0.profit, 0) AS profit
              FROM s0 LEFT JOIN r0 ON r0.product_id = s0.product_id)
            """;

    /** Level = the number typed on the product (min stock) or, if 0, about 15 days of the last 90 days' sales. */
    public List<Object[]> lowStock(java.time.LocalDate today) {
        return rows(SOLD_90 + """
                SELECT p.id, p.part_number, p.name, b.name, p.stock_qty,
                       CASE WHEN p.min_stock > 0 THEN p.min_stock
                            ELSE CAST(CEIL(COALESCE(s.qty, 0) / 90.0 * 15) AS integer) END AS lvl,
                       (p.min_stock <= 0) AS from_sales, COALESCE(s.qty, 0), p.rack_location,
                       ls.name, ls.phone, ls.id
                FROM products p
                LEFT JOIN brands b ON b.id = p.brand_id
                LEFT JOIN sold s ON s.product_id = p.id
                LEFT JOIN LATERAL (SELECT sp.id, sp.name, sp.phone
                                   FROM purchase_items pi
                                   JOIN purchases pu ON pu.id = pi.purchase_id AND pu.status = 'ACTIVE'
                                   JOIN suppliers sp ON sp.id = pu.supplier_id
                                   WHERE pi.product_id = p.id AND pu.shop_id = :shopId
                                   ORDER BY pu.purchase_date DESC, pu.id DESC LIMIT 1) ls ON TRUE
                WHERE p.shop_id = :shopId AND p.active
                  AND (p.min_stock > 0 OR COALESCE(s.qty, 0) >= 3)
                  AND p.stock_qty <= CASE WHEN p.min_stock > 0 THEN p.min_stock
                                          ELSE CAST(CEIL(COALESCE(s.qty, 0) / 90.0 * 15) AS integer) END
                ORDER BY p.stock_qty / GREATEST(COALESCE(s.qty, 0) / 90.0, 0.01) ASC, p.id
                LIMIT 300
                """, Map.of("today", today));
    }

    private static final String DEAD_FILTER = """
            FROM products p
            WHERE p.shop_id = :shopId AND p.active AND p.stock_qty > 0
              AND p.created_at < CAST(:today AS date) - 90
              AND NOT EXISTS (SELECT 1 FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
                              WHERE ii.product_id = p.id AND i.status = 'ACTIVE'
                                AND i.invoice_date >= CAST(:today AS date) - 90)
            """;

    public Object[] deadTotals(java.time.LocalDate today) {
        return (Object[]) scalar("SELECT COUNT(*), COALESCE(SUM(p.stock_qty * p.purchase_price), 0) " + DEAD_FILTER,
                Map.of("today", today));
    }

    public List<Object[]> dead(java.time.LocalDate today) {
        return rows("""
                SELECT p.id, p.part_number, p.name,
                       (SELECT b.name FROM brands b WHERE b.id = p.brand_id), p.stock_qty,
                       p.stock_qty * p.purchase_price AS value,
                       (SELECT MAX(i.invoice_date) FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
                         WHERE ii.product_id = p.id AND i.status = 'ACTIVE')
                """ + DEAD_FILTER + " ORDER BY value DESC LIMIT 100", Map.of("today", today));
    }

    public List<Object[]> fast(java.time.LocalDate today) {
        return rows(SOLD_90 + """
                SELECT p.id, p.part_number, p.name, s.qty, s.revenue, s.profit, p.stock_qty
                FROM sold s JOIN products p ON p.id = s.product_id
                WHERE p.shop_id = :shopId
                ORDER BY s.qty DESC LIMIT 20
                """, Map.of("today", today));
    }

    public List<Object[]> byCategory() {
        return rows("""
                SELECT COALESCE(c.name, 'No category'), COUNT(*),
                       COALESCE(SUM(GREATEST(p.stock_qty, 0) * p.purchase_price), 0) AS value
                FROM products p LEFT JOIN categories c ON c.id = p.category_id
                WHERE p.shop_id = :shopId AND p.active
                GROUP BY 1 ORDER BY value DESC LIMIT 10
                """, Map.of());
    }

    // ---------------- one customer ----------------

    public Object[] profileStats(long cid, java.time.LocalDate today) {
        return (Object[]) scalar("""
                SELECT COUNT(*), COALESCE(SUM(grand_total), 0), MIN(invoice_date), MAX(invoice_date),
                       COALESCE(SUM(grand_total) FILTER (WHERE invoice_date >= CAST(:today AS date) - 365), 0),
                       COALESCE(SUM(grand_total - credited_amount - paid_amount)
                                FILTER (WHERE grand_total - credited_amount - paid_amount > 0), 0)
                FROM invoices WHERE shop_id = :shopId AND customer_id = :cid AND status = 'ACTIVE'
                """, Map.of("cid", cid, "today", today));
    }

    /** returned (credit note totals), returned net of refunds, money received. */
    public Object[] profileMoney(long cid) {
        return (Object[]) scalar("""
                SELECT COALESCE((SELECT SUM(grand_total) FROM credit_notes WHERE shop_id = :shopId AND customer_id = :cid), 0),
                       COALESCE((SELECT SUM(grand_total - refund_amount) FROM credit_notes WHERE shop_id = :shopId AND customer_id = :cid), 0),
                       COALESCE((SELECT SUM(amount) FROM payments WHERE shop_id = :shopId AND customer_id = :cid AND status = 'ACTIVE'), 0)
                """, Map.of("cid", cid));
    }

    public Object avgDaysToPay(long cid) {
        return scalar("""
                SELECT SUM(GREATEST(p.payment_date - i.invoice_date, 0) * p.amount) / NULLIF(SUM(p.amount), 0)
                FROM payments p JOIN invoices i ON i.id = p.invoice_id
                WHERE p.shop_id = :shopId AND p.customer_id = :cid AND p.status = 'ACTIVE' AND i.status = 'ACTIVE'
                """, Map.of("cid", cid));
    }

    public List<Object[]> topProducts(long cid, java.time.LocalDate today) {
        return rows("""
                SELECT pr.id, pr.part_number, pr.name, SUM(ii.quantity), SUM(ii.taxable_amount)
                FROM invoice_items ii
                JOIN invoices i ON i.id = ii.invoice_id
                JOIN products pr ON pr.id = ii.product_id
                WHERE i.shop_id = :shopId AND i.customer_id = :cid AND i.status = 'ACTIVE'
                  AND i.invoice_date >= CAST(:today AS date) - 365
                GROUP BY pr.id, pr.part_number, pr.name
                ORDER BY SUM(ii.taxable_amount) DESC LIMIT 10
                """, Map.of("cid", cid, "today", today));
    }

    public List<Object[]> recentBills(long cid) {
        return rows("""
                SELECT id, invoice_no, invoice_date, grand_total, grand_total - credited_amount - paid_amount, status
                FROM invoices WHERE shop_id = :shopId AND customer_id = :cid
                ORDER BY invoice_date DESC, id DESC LIMIT 15
                """, Map.of("cid", cid));
    }

    /** One line per payment the customer made (parts of one payment settled on several bills are added up). */
    public List<Object[]> recentPayments(long cid) {
        return rows("""
                SELECT payment_date, SUM(amount), method, reference
                FROM payments WHERE shop_id = :shopId AND customer_id = :cid AND status = 'ACTIVE'
                GROUP BY payment_date, method, reference, date_trunc('second', created_at)
                ORDER BY payment_date DESC, MIN(id) DESC LIMIT 10
                """, Map.of("cid", cid));
    }
}
