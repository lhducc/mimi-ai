-- Business policies migration for LOTTE: F-004, F-007, F-014, F-015, F-016, Small Amount (1-999 VND).

-- F-004 / SD-07: per-user voucher usage limit (default 1, configurable by admin).
ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS per_user_limit INT NOT NULL DEFAULT 1;
ALTER TABLE voucher_redemptions ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id);
UPDATE voucher_redemptions vr SET user_id = b.user_id FROM bookings b WHERE vr.booking_id = b.id AND vr.user_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_voucher_redemptions_voucher_user ON voucher_redemptions(voucher_id, user_id);

-- F-007: voucher reservation commitment snapshot + Small Amount 1-999 VND adjustment tracking.
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS voucher_discount_snapshot INT,
  ADD COLUMN IF NOT EXISTS voucher_reserved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS voucher_reservation_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS original_amount INT,
  ADD COLUMN IF NOT EXISTS adjustment_amount INT NOT NULL DEFAULT 0;

-- F-014 / MR-05: staff cinema assignment (does NOT auto-grant cinemas to existing staff).
CREATE TABLE IF NOT EXISTS staff_cinemas (
  id BIGSERIAL PRIMARY KEY,
  staff_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cinema_id BIGINT NOT NULL REFERENCES cinemas(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assigned_by BIGINT REFERENCES users(id),
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','REVOKED')),
  UNIQUE (staff_id, cinema_id)
);
CREATE INDEX IF NOT EXISTS idx_staff_cinemas_staff ON staff_cinemas(staff_id, status);
CREATE INDEX IF NOT EXISTS idx_staff_cinemas_cinema ON staff_cinemas(cinema_id, status);

-- F-015: standardize payment/refund transactions with positive amounts and explicit tx_type/tx_status.
ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS tx_type VARCHAR(20) NOT NULL DEFAULT 'PAYMENT' CHECK (tx_type IN ('PAYMENT','REFUND')),
  ADD COLUMN IF NOT EXISTS tx_status VARCHAR(20) NOT NULL DEFAULT 'SUCCESS' CHECK (tx_status IN ('PENDING','SUCCESS','FAILED'));
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_outcome_check;
UPDATE payments
SET tx_type = 'REFUND', tx_status = 'SUCCESS', amount = ABS(amount), outcome = 'REFUND'
WHERE outcome LIKE 'REFUND%' OR amount < 0;
UPDATE payments
SET tx_type = 'PAYMENT', tx_status = CASE WHEN outcome = 'SUCCESS' THEN 'SUCCESS' ELSE 'FAILED' END
WHERE tx_type = 'PAYMENT' AND outcome NOT LIKE 'REFUND%';

-- F-016 / SD-04: auditable loyalty ledger + allow negative point debt when earned points were already spent.
ALTER TABLE memberships DROP CONSTRAINT IF EXISTS memberships_points_check;
CREATE TABLE IF NOT EXISTS loyalty_ledger (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
  kind VARCHAR(20) NOT NULL CHECK (kind IN ('EARN','REDEEM','REVERT','ADJUST')),
  points INT NOT NULL,
  note VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_loyalty_ledger_user ON loyalty_ledger(user_id, created_at DESC);
