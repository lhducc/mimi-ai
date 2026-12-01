-- Business policies migration for CINESTAR: F-014 (staff_cinemas), F-015 (positive REFUND tx_type/tx_status).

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
