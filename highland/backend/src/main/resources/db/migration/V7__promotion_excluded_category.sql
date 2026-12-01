-- Dieu kien loai tru danh muc khoi phan giam gia (vd. ca phe dong goi). Tuong thich PostgreSQL va H2. Khong sua V1..V6.
ALTER TABLE promotion ADD COLUMN excluded_category_id VARCHAR(64) REFERENCES category (id);
