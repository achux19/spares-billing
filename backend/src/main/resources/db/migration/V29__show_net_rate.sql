-- Optional bill column: final price of one piece (after discount, with GST). Off by default; each shop switches it on in Settings.
ALTER TABLE shop_settings ADD COLUMN show_net_rate BOOLEAN NOT NULL DEFAULT FALSE;
