CREATE TABLE partner_sessions (
    token_hash TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    expires_at REAL NOT NULL
);
CREATE TABLE partner_attempts (
    session_hash TEXT NOT NULL REFERENCES partner_sessions(token_hash) ON DELETE CASCADE,
    request_id TEXT NOT NULL,
    partner TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    status TEXT NOT NULL,
    result TEXT,
    PRIMARY KEY (session_hash, request_id)
);
