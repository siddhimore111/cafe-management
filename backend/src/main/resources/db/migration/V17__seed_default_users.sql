-- V17__seed_default_users.sql
INSERT INTO cafe_users (business_id, username, password, role, active, full_name, email, phone, created_at)
VALUES 
(1, 'admin', 'admin', 'ADMIN', 1, 'Admin User', 'admin@ajalkar.com', '9876543210', CURRENT_TIMESTAMP),
(1, 'cafe_admin', 'admin', 'CAFE_ADMIN', 1, 'Cafe Manager', 'cafe@ajalkar.com', '9876543211', CURRENT_TIMESTAMP);
