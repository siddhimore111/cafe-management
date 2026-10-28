-- V10__widen_logo_column.sql
-- Allow storing large base64 data URLs for cafe logo
ALTER TABLE cafe_settings ALTER COLUMN logo VARCHAR(MAX);

