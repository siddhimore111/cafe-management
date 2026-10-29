-- V20__add_printer_hardware_settings.sql
-- Add thermal printer and hardware configuration columns to cafe_settings

ALTER TABLE cafe_settings ADD kot_printer_device VARCHAR(255);
ALTER TABLE cafe_settings ADD paper_width VARCHAR(20) DEFAULT '80mm';
ALTER TABLE cafe_settings ADD direct_print_enabled BIT DEFAULT 0;
ALTER TABLE cafe_settings ADD cut_paper BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD open_cash_drawer BIT DEFAULT 0;
ALTER TABLE cafe_settings ADD kot_sound_alert BIT DEFAULT 1;
