CREATE TABLE accounts (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    default_address_id TEXT REFERENCES addresses(id) ON DELETE SET NULL,
    consent_version TEXT,
    consent_at TEXT,
    created_at TEXT NOT NULL
);
CREATE TABLE addresses (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    detail TEXT NOT NULL,
    area TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    accuracy REAL
);
CREATE INDEX addresses_owner ON addresses(account_id);
CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
);
CREATE INDEX sessions_owner ON sessions(account_id);
CREATE TABLE auth_attempts (
    scope TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL,
    resets_at TEXT NOT NULL
);
CREATE TABLE reminders (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    at TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0, 1))
);
CREATE INDEX reminders_owner ON reminders(account_id, at, id);
CREATE TABLE orders (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK(kind IN ('cinema', 'bus', 'food')),
    status TEXT NOT NULL CHECK(status IN ('saved', 'cancelled')),
    amount INTEGER NOT NULL CHECK(amount >= 0),
    snapshot TEXT NOT NULL,
    created_at TEXT NOT NULL,
    scheduled_at TEXT,
    cancelled_at TEXT,
    idempotency_key TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    UNIQUE(account_id, idempotency_key)
);
CREATE INDEX orders_owner ON orders(account_id, created_at, id);
-- This ledger belongs ONLY to the local sandbox, not real partner inventory.
CREATE TABLE sandbox_seat_claims (
    resource TEXT NOT NULL,
    seat TEXT NOT NULL,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    PRIMARY KEY(resource, seat)
);
CREATE INDEX claims_order ON sandbox_seat_claims(order_id);
