-- V21: website pages. Extra settings (contact email, map link, About texts, footer notice),
-- customer enquiries sent from the website's contact form, and public PDF documents.
ALTER TABLE shop_website
    ADD COLUMN email           VARCHAR(120),
    ADD COLUMN map_url         VARCHAR(500),
    ADD COLUMN service_text    TEXT,
    ADD COLUMN commitment_text TEXT,
    ADD COLUMN notice          VARCHAR(300);

CREATE TABLE website_enquiries (
    id          BIGSERIAL    PRIMARY KEY,
    shop_id     BIGINT       NOT NULL REFERENCES shops (id),
    name        VARCHAR(80)  NOT NULL,
    phone       VARCHAR(20)  NOT NULL,
    email       VARCHAR(120),
    product     VARCHAR(120),
    part_number VARCHAR(60),
    quantity    VARCHAR(20),
    message     VARCHAR(1000) NOT NULL,
    status      VARCHAR(10)  NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'DONE')),
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_website_enquiries_shop ON website_enquiries (shop_id, status, id DESC);

CREATE TABLE website_documents (
    id         BIGSERIAL    PRIMARY KEY,
    shop_id    BIGINT       NOT NULL REFERENCES shops (id),
    title      VARCHAR(120) NOT NULL,
    data       BYTEA        NOT NULL,
    size_bytes INTEGER      NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_website_documents_shop ON website_documents (shop_id, id DESC);
