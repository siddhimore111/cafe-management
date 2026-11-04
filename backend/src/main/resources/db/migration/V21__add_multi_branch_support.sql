-- V21: MULTI-BRANCH AND BUSINESS ISOLATION SCHEMA ENHANCEMENT

CREATE TABLE cafe_branches (
    id BIGINT IDENTITY NOT NULL,
    business_id BIGINT NOT NULL,
    branch_name VARCHAR(150) NOT NULL,
    branch_code VARCHAR(50),
    address VARCHAR(300),
    city VARCHAR(100),
    state VARCHAR(100),
    phone VARCHAR(30),
    manager_name VARCHAR(100),
    status VARCHAR(30) DEFAULT 'ACTIVE' NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

CREATE INDEX idx_cafe_branches_biz ON cafe_branches(business_id, status);

INSERT INTO cafe_branches (business_id, branch_name, branch_code, address, city, state, phone, manager_name, status)
VALUES (1, 'Main Branch (HQ)', 'HQ-01', 'Primary Location', 'Pune', 'Maharashtra', '9876543210', 'General Manager', 'ACTIVE');

ALTER TABLE cafe_users ADD branch_id BIGINT DEFAULT 1;
CREATE INDEX idx_cafe_users_branch ON cafe_users(business_id, branch_id);

ALTER TABLE cafe_tables ADD branch_id BIGINT DEFAULT 1;
CREATE INDEX idx_cafe_tables_branch ON cafe_tables(business_id, branch_id);

ALTER TABLE cafe_orders ADD branch_id BIGINT DEFAULT 1;
CREATE INDEX idx_cafe_orders_branch ON cafe_orders(business_id, branch_id, status);

ALTER TABLE cafe_kots ADD branch_id BIGINT DEFAULT 1;
CREATE INDEX idx_cafe_kots_branch ON cafe_kots(business_id, branch_id, status);

ALTER TABLE cafe_bills ADD branch_id BIGINT DEFAULT 1;
CREATE INDEX idx_cafe_bills_branch ON cafe_bills(business_id, branch_id, status);

ALTER TABLE cafe_payments ADD branch_id BIGINT DEFAULT 1;
CREATE INDEX idx_cafe_payments_branch ON cafe_payments(business_id, branch_id, status);
