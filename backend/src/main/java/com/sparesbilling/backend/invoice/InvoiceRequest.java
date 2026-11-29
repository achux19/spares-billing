package com.sparesbilling.backend.invoice;

import com.sparesbilling.backend.common.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record InvoiceRequest(
        Long customerId,                                   // omit = walk-in customer
        @NotEmpty @Valid List<Item> items,
        @DecimalMin("0.0") @Digits(integer = 10, fraction = 2) BigDecimal paidAmount,  // omit = paid in full
        PaymentMethod paymentMethod,                       // default CASH
        @Size(max = 100) String walkInName,                // optional, used only when customerId is omitted
        @Size(max = 20) String walkInPhone
) {
    public record Item(
            @NotNull Long productId,
            @NotNull @Min(1) Integer quantity,
            @DecimalMin("0.0") @Digits(integer = 10, fraction = 2) BigDecimal discountAmount,  // Rs off this line, GST-inclusive
            Long priceId                                     // optional: one of the part's last 3 prices (omit = current price)
    ) {}
}