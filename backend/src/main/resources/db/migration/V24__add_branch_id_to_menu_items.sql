-- V24: ADD BRANCH_ID COLUMN TO CAFE_MENU_ITEMS FOR BRANCH-SPECIFIC MENU CONTROL
ALTER TABLE cafe_menu_items ADD branch_id BIGINT DEFAULT NULL;
CREATE INDEX idx_cafe_menu_items_branch ON cafe_menu_items(business_id, branch_id);
