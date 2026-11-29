-- V22: price history per part, so billing can offer the last few prices (old stock bought at an old MRP)
-- without anyone editing the product back and forth.
CREATE TABLE product_prices (
    id            BIGSERIAL     PRIMARY KEY,
    shop_id       BIGINT        NOT NULL REFERENCES shops (id),
    product_id    BIGINT        NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    mrp           NUMERIC(12,2) NOT NULL,
    selling_price NUMERIC(12,2) NOT NULL,
    created_at    TIMESTAMP     NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_product_prices_product ON product_prices (shop_id, product_id, id DESC);

-- today's price of every existing part is its first history row
INSERT INTO product_prices (shop_id, product_id, mrp, selling_price)
SELECT shop_id, id, mrp, selling_price FROM products;
