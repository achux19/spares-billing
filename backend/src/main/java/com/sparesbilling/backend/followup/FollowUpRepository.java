package com.sparesbilling.backend.followup;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FollowUpRepository extends JpaRepository<FollowUp, Long> {
    List<FollowUp> findTop50ByCustomerIdOrderByStatusDescDueDateAsc(Long customerId);
}
