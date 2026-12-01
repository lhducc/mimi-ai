-- MoMo TEST-environment orders (test-payment.momo.vn). One booking can have several attempts; at most one is applied.
CREATE TABLE momo_orders (
  order_id    VARCHAR(64) PRIMARY KEY,
  booking_id  BIGINT NOT NULL REFERENCES bookings(id),
  amount      BIGINT NOT NULL,
  status      VARCHAR(16) NOT NULL CHECK (status IN ('CREATED','PAID','FAILED','NOT_APPLIED')),
  result_code VARCHAR(10),
  trans_id    VARCHAR(40),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ
);
CREATE INDEX idx_momo_orders_booking ON momo_orders(booking_id, created_at DESC);
