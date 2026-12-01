-- Vai tro STORE (man hinh quan/barista): tai khoan gan voi mot cua hang va trang thai truc theo cua hang.
-- Tuong thich PostgreSQL va H2 (MODE=PostgreSQL). Khong sua V1-V4.

ALTER TABLE app_user ADD COLUMN store_id VARCHAR(64) REFERENCES store (id);
CREATE INDEX idx_app_user_store ON app_user (store_id);

-- on_duty: co bat "dang truc" hay khong; last_seen_at: lan cuoi cua hang goi API /store/*.
-- Hieu luc truc = on_duty va last_seen_at khong qua 5 phut.
CREATE TABLE store_duty (
    store_id     VARCHAR(64) PRIMARY KEY REFERENCES store (id),
    on_duty      BOOLEAN NOT NULL DEFAULT FALSE,
    last_seen_at TIMESTAMP WITH TIME ZONE,
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL
);
