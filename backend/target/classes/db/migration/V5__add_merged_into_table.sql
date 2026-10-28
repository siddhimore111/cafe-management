ALTER TABLE cafe_tables ADD merged_into_table_id bigint;
ALTER TABLE cafe_tables ADD CONSTRAINT fk_merged_into_table FOREIGN KEY (merged_into_table_id) REFERENCES cafe_tables(id);
