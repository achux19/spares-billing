-- V23: an optional separate logo for the customer website (the print logo is used when this is empty)
ALTER TABLE branding
    ADD COLUMN site_logo_data BYTEA,
    ADD COLUMN site_logo_type VARCHAR(50);
