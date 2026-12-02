-- Paid bookings cancelled by an admin are refunded (simulated), not just cancelled.
ALTER TABLE bookings ADD COLUMN refunded_at TIMESTAMPTZ, ADD COLUMN refund_amount INT;
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check CHECK (status IN ('PENDING_PAYMENT','CONFIRMED','CANCELLED','EXPIRED','REFUNDED'));
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_outcome_check;
ALTER TABLE payments ADD CONSTRAINT payments_outcome_check CHECK (outcome IN ('SUCCESS','FAILED','CANCELLED','REFUND'));
