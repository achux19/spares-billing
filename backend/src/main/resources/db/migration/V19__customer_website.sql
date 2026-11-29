-- V19: customer website (public catalogue). Per-part visibility and one settings row per shop.
ALTER TABLE products ADD COLUMN show_on_website BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX idx_products_website ON products (shop_id) WHERE show_on_website AND active;

CREATE TABLE shop_website (
    id           BIGSERIAL    PRIMARY KEY,
    shop_id      BIGINT       NOT NULL REFERENCES shops (id),
    enabled      BOOLEAN      NOT NULL DEFAULT FALSE,
    show_price   BOOLEAN      NOT NULL DEFAULT TRUE,
    whatsapp     VARCHAR(15),
    phone        VARCHAR(20),
    theme        VARCHAR(20)  NOT NULL DEFAULT 'BLACK_YELLOW' CHECK (theme IN ('BLACK_YELLOW', 'WHITE_YELLOW', 'YELLOW')),
    accent_color VARCHAR(7),
    tagline      VARCHAR(120),
    about        TEXT,
    hours        VARCHAR(200),
    updated_at   TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_shop_website_shop UNIQUE (shop_id)
);
