CREATE TABLE cafe_setting_payment_methods (
    cafe_setting_id BIGINT NOT NULL,
    payment_method VARCHAR(255) NOT NULL,
    CONSTRAINT fk_cafe_setting_payment_methods FOREIGN KEY (cafe_setting_id) REFERENCES cafe_settings(id) ON DELETE CASCADE
);

ALTER TABLE cafe_settings DROP COLUMN upi_id;
ALTER TABLE cafe_settings DROP COLUMN merchant_id;
