-- V25: an optional big photo for the top of the customer website home page
ALTER TABLE branding
    ADD COLUMN hero_data BYTEA,
    ADD COLUMN hero_type VARCHAR(50);
