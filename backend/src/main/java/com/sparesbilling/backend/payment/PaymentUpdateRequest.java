package com.sparesbilling.backend.payment;

import com.sparesbilling.backend.common.PaymentMethod;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Correct a payment that was entered wrongly. invoiceId null = keep it on account. */
public record PaymentUpdateRequest(
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
        @NotNull PaymentMethod method,
        @NotNull LocalDate paymentDate,
        Long invoiceId,
        @Size(max = 100) String reference,
        @Size(max = 255) String notes
) {}
