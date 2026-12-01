-- Mã ưu đãi theo bậc giá trị đơn (mô phỏng cấu trúc ưu đãi công khai trên trang đặt hàng).
CREATE TABLE promotion (
    code             VARCHAR(32) PRIMARY KEY,
    title            VARCHAR(200) NOT NULL,
    description      VARCHAR(500),
    discount_percent INTEGER NOT NULL,
    min_subtotal     BIGINT NOT NULL,
    max_discount     BIGINT,
    active           BOOLEAN NOT NULL,
    sort_order       INTEGER NOT NULL
);

ALTER TABLE cart ADD COLUMN promo_code VARCHAR(32);
ALTER TABLE orders ADD COLUMN promo_code VARCHAR(32);
