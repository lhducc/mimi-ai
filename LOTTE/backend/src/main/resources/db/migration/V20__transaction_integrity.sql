-- BR-04: one open (pending) booking per customer and showtime, enforced by the database.
-- Existing duplicates: keep the newest pending booking, cancel the older ones and release their seats.
WITH dup AS (
  SELECT id FROM (SELECT id, row_number() OVER (PARTITION BY user_id, showtime_id ORDER BY id DESC) rn
                  FROM bookings WHERE status = 'PENDING_PAYMENT') x WHERE rn > 1),
rel AS (UPDATE booking_seats SET active = false WHERE booking_id IN (SELECT id FROM dup) RETURNING 1)
UPDATE bookings SET status = 'CANCELLED', cancelled_at = now() WHERE id IN (SELECT id FROM dup);
CREATE UNIQUE INDEX uq_bookings_one_pending ON bookings(user_id, showtime_id) WHERE status = 'PENDING_PAYMENT';

-- F-010: payments taken but not applied must be reconciled by an administrator.
ALTER TABLE momo_orders DROP CONSTRAINT IF EXISTS momo_orders_status_check;
ALTER TABLE momo_orders ADD CONSTRAINT momo_orders_status_check CHECK (status IN ('CREATED','PAID','FAILED','NOT_APPLIED','REFUNDED'));
ALTER TABLE momo_orders ADD COLUMN reason VARCHAR(200), ADD COLUMN paid_amount BIGINT,
  ADD COLUMN resolved_at TIMESTAMPTZ, ADD COLUMN resolved_by BIGINT REFERENCES users(id);
CREATE INDEX idx_momo_orders_reconcile ON momo_orders(status, created_at DESC) WHERE status IN ('NOT_APPLIED','REFUNDED');

-- F-015: record how much was refunded, like the other two cinemas.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS refund_amount INT;
