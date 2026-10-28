-- V1__init.sql

CREATE TABLE cafe_menu_items (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL,
    category_name VARCHAR(255) NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    price DECIMAL(10, 2) NOT NULL,
    vegetarian BIT NOT NULL DEFAULT 1,
    preparation_time_mins INT,
    available BIT NOT NULL DEFAULT 1
);

CREATE TABLE cafe_item_modifiers (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    menu_item_id BIGINT NOT NULL,
    CONSTRAINT fk_cafe_item_modifier_menu_item FOREIGN KEY (menu_item_id) REFERENCES cafe_menu_items (id) ON DELETE CASCADE
);

CREATE TABLE cafe_modifier_options (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    label VARCHAR(255) NOT NULL,
    price_delta DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    modifier_id BIGINT NOT NULL,
    CONSTRAINT fk_cafe_modifier_option_modifier FOREIGN KEY (modifier_id) REFERENCES cafe_item_modifiers (id) ON DELETE CASCADE
);
