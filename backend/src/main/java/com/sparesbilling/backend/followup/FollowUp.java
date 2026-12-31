package com.sparesbilling.backend.followup;

import com.sparesbilling.backend.tenant.TenantGuardListener;
import com.sparesbilling.backend.tenant.TenantOwned;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.TenantId;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** A reminder about a customer: "call him on 5 Jan about the payment". */
@Entity
@Table(name = "customer_followups")
@Getter
@Setter
@NoArgsConstructor
@EntityListeners(TenantGuardListener.class)
public class FollowUp implements TenantOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(nullable = false, length = 300)
    private String note;

    /** CALL, PAYMENT or OTHER */
    @Column(nullable = false, length = 10)
    private String type = "CALL";

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    /** OPEN or DONE */
    @Column(nullable = false, length = 10)
    private String status = "OPEN";

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "done_at")
    private LocalDateTime doneAt;

    @TenantId
    @Column(name = "shop_id", nullable = false, updatable = false)
    private Long shopId;
}
