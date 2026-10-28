-- V16__add_user_profile_columns.sql
ALTER TABLE cafe_users ADD full_name VARCHAR(255) NULL;
ALTER TABLE cafe_users ADD email VARCHAR(255) NULL;
ALTER TABLE cafe_users ADD phone VARCHAR(50) NULL;
