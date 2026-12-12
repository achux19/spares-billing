-- V26: every sentence of the customer website can be edited by the shop (key -> text),
-- and a photo gallery (for example the hose crimping machine at work).
CREATE TABLE website_content (
    id            BIGSERIAL    PRIMARY KEY,
    shop_id       BIGINT       NOT NULL REFERENCES shops (id),
    content_key   VARCHAR(80)  NOT NULL,
    content_value TEXT         NOT NULL,
    updated_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_website_content UNIQUE (shop_id, content_key)
);

CREATE TABLE website_gallery (
    id         BIGSERIAL    PRIMARY KEY,
    shop_id    BIGINT       NOT NULL REFERENCES shops (id),
    group_name VARCHAR(20)  NOT NULL DEFAULT 'hose',
    caption    VARCHAR(200),
    sort_order INTEGER      NOT NULL DEFAULT 0,
    full_data  BYTEA        NOT NULL,
    thumb_data BYTEA        NOT NULL,
    size_bytes INTEGER      NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_website_gallery_shop ON website_gallery (shop_id, group_name, sort_order, id);
