-- V14__add_customizations_to_menu_items.sql
-- Add customizations column to cafe_menu_items to store variant presets and customization groups

ALTER TABLE cafe_menu_items ADD customizations NVARCHAR(MAX);
