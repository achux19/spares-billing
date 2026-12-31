-- Reminders about customers ("call on 5 Jan about the payment"), shown on the Insights dashboard.
CREATE TABLE customer_followups (
    id          BIGSERIAL PRIMARY KEY,
    shop_id     BIGINT       NOT NULL REFERENCES shops (id),
    customer_id BIGINT       NOT NULL REFERENCES customers (id),
    note        VARCHAR(300) NOT NULL,
    type        VARCHAR(10)  NOT NULL DEFAULT 'CALL' CHECK (type IN ('CALL', 'PAYMENT', 'OTHER')),
    due_date    DATE         NOT NULL,
    status      VARCHAR(10)  NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'DONE')),
    created_by  BIGINT REFERENCES users (id),
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    done_at     TIMESTAMP
);
CREATE INDEX idx_followups_shop_status_due ON customer_followups (shop_id, status, due_date);
CREATE INDEX idx_followups_customer ON customer_followups (customer_id);

-- extra indexes for the supplier column of the buy list and for returns
CREATE INDEX IF NOT EXISTS idx_purchase_items_product ON purchase_items (product_id);
CREATE INDEX IF NOT EXISTS idx_credit_notes_shop_customer ON credit_notes (shop_id, customer_id);
