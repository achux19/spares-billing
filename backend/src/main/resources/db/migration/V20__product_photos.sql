-- V20: part photos for the customer website. Every photo is re-compressed by the server before it is stored
-- (full size max 1200 px, plus a small thumbnail), so a photo costs roughly 60-150 KB of disk.
CREATE TABLE product_images (
                                id          BIGSERIAL   PRIMARY KEY,
                                shop_id     BIGINT      NOT NULL REFERENCES shops (id),
                                product_id  BIGINT      NOT NULL REFERENCES products (id) ON DELETE CASCADE,
                                sort_order  INTEGER     NOT NULL DEFAULT 0,
                                full_data   BYTEA       NOT NULL,
                                thumb_data  BYTEA       NOT NULL,
                                size_bytes  INTEGER     NOT NULL,
                                created_at  TIMESTAMP   NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_product_images_product ON product_images (shop_id, product_id, sort_order, id);
