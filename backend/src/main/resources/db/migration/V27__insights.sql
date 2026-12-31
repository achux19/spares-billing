-- Customer (CRM) and stock dashboards: a few indexes so the summary queries stay fast on a small server,
-- and the Insights module switched on for the first shop (other shops: Super Admin switches it on).
CREATE INDEX IF NOT EXISTS idx_invoices_shop_customer ON invoices (shop_id, customer_id) WHERE status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_payments_shop_date ON payments (shop_id, payment_date);
CREATE INDEX IF NOT EXISTS idx_products_shop_active ON products (shop_id) WHERE active;

INSERT INTO shop_features (shop_id, feature_key, enabled) VALUES (1, 'INSIGHTS', TRUE)
ON CONFLICT (shop_id, feature_key) DO NOTHING;
CREATE INDEX IF NOT EXISTS idx_purchase_items_product ON purchase_items (product_id);
CREATE INDEX IF NOT EXISTS idx_credit_notes_shop_customer ON credit_notes (shop_id, customer_id);
