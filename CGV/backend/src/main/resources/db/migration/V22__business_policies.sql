-- Business policies migration for CGV: F-007, F-008, Child-Only, F-014, F-015, F-016, SD-05, Small Amount (1-999 VND).

-- F-007 voucher reservation snapshot + Child-Only flags + Small Amount 1-999 VND adjustment.
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS voucher_discount_snapshot INT,
  ADD COLUMN IF NOT EXISTS voucher_reserved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS voucher_reservation_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS child_only_warning BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS requires_counter_verification BOOLEAN NOT NULL DEFAULT FALSE,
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

-- F-016 / SD-04: allow negative point balance (auditable debt) when earned points were already spent before refund.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_points_check;

-- SD-05: membership tier history on upgrade and downgrade.
CREATE TABLE IF NOT EXISTS membership_tier_history (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  previous_tier VARCHAR(30),
  new_tier VARCHAR(30) NOT NULL,
  annual_spend BIGINT NOT NULL,
  reason VARCHAR(120),
  booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tier_history_user ON membership_tier_history(user_id, changed_at DESC);
