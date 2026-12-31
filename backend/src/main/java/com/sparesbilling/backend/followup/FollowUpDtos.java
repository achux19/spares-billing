package com.sparesbilling.backend.followup;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public final class FollowUpDtos {
    private FollowUpDtos() {}

    public record Request(@NotNull Long customerId, @NotBlank @Size(max = 300) String note,
                          @Pattern(regexp = "CALL|PAYMENT|OTHER") String type, @NotNull LocalDate dueDate) {}

    public record Row(Long id, Long customerId, String customerName, String customerPhone, String note, String type,
                      LocalDate dueDate, String status, boolean overdue) {}
}
