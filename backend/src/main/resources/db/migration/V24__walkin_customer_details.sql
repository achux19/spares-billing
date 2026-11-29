-- V24: optional name and phone for walk-in customers, so a bill shows who bought
ALTER TABLE invoices
    ADD COLUMN walk_in_name  VARCHAR(100),
    ADD COLUMN walk_in_phone VARCHAR(20);
