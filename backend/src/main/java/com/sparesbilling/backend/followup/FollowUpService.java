package com.sparesbilling.backend.followup;

import com.sparesbilling.backend.common.CurrentUser;
import com.sparesbilling.backend.common.NotFoundException;
import com.sparesbilling.backend.customer.CustomerRepository;
import com.sparesbilling.backend.followup.FollowUpDtos.Request;
import com.sparesbilling.backend.followup.FollowUpDtos.Row;
import com.sparesbilling.backend.tenant.TenantContext;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FollowUpService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final FollowUpRepository repo;
    private final CustomerRepository customers;
    private final CurrentUser currentUser;

    @PersistenceContext
    private EntityManager em;

    private static LocalDate ld(Object o) {
        return o instanceof Date d ? d.toLocalDate() : LocalDate.parse(o.toString().substring(0, 10));
    }

    @SuppressWarnings("unchecked")
    private List<Row> query(String where, Object customerId) {
        LocalDate today = LocalDate.now(ZONE);
        var q = em.createNativeQuery(
                "SELECT f.id, f.customer_id, c.name, c.phone, f.note, f.type, f.due_date, f.status "
                + "FROM customer_followups f JOIN customers c ON c.id = f.customer_id "
                + "WHERE f.shop_id = :shopId AND " + where
                + " ORDER BY (f.status = 'OPEN') DESC, f.due_date ASC, f.id ASC LIMIT 100");
        q.setParameter("shopId", TenantContext.requireShopId());
        if (customerId != null) q.setParameter("cid", customerId);
        return ((List<Object[]>) q.getResultList()).stream().map(r -> {
            LocalDate due = ld(r[6]);
            return new Row(((Number) r[0]).longValue(), ((Number) r[1]).longValue(), (String) r[2], (String) r[3],
                    (String) r[4], (String) r[5], due, (String) r[7], "OPEN".equals(r[7]) && due.isBefore(today));
        }).toList();
    }

    /** All open reminders (overdue first), for the dashboard. */
    @Transactional(readOnly = true)
    public List<Row> open() {
        return query("f.status = 'OPEN'", null);
    }

    @Transactional(readOnly = true)
    public List<Row> forCustomer(Long customerId) {
        return query("f.customer_id = :cid AND (f.status = 'OPEN' OR f.done_at > NOW() - INTERVAL '60 days')", customerId);
    }

    @Transactional
    public void create(Request req) {
        customers.findById(req.customerId()).orElseThrow(() -> new NotFoundException("Customer not found"));
        FollowUp f = new FollowUp();
        f.setCustomerId(req.customerId());
        f.setNote(req.note().trim());
        f.setType(req.type() == null ? "CALL" : req.type());
        f.setDueDate(req.dueDate());
        f.setCreatedBy(currentUser.id());
        repo.save(f);
    }

    @Transactional
    public void done(Long id) {
        FollowUp f = repo.findById(id).orElseThrow(() -> new NotFoundException("Follow-up not found"));
        f.setStatus("DONE");
        f.setDoneAt(LocalDateTime.now());
    }

    @Transactional
    public void delete(Long id) {
        FollowUp f = repo.findById(id).orElseThrow(() -> new NotFoundException("Follow-up not found"));
        repo.delete(f);
    }
}
