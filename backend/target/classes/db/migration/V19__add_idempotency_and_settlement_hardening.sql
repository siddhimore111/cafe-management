-- V19__add_idempotency_and_settlement_hardening.sql
-- Add idempotency_key to cafe_payments and version to cafe_bills

ALTER TABLE cafe_payments ADD idempotency_key VARCHAR(100);
CREATE INDEX idx_cafe_payments_idemp ON cafe_payments (business_id, idempotency_key);

ALTER TABLE cafe_bills ADD version BIGINT DEFAULT 0 NOT NULL;
