"""Versioned scrypt passwords and opaque, hashed bearer sessions; no new dependency."""
import hashlib
import hmac
import secrets


def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode('utf-8'), salt=bytes.fromhex(salt), n=16384, r=8, p=1, dklen=32)
    return f'scrypt-v1${salt}${digest.hex()}'


def verify_password(password, encoded):
    try:
        version, salt, _ = encoded.split('$')
        return version == 'scrypt-v1' and hmac.compare_digest(password_hash(password, salt), encoded)
    except (ValueError, TypeError):
        return False


def token_hash(token):
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


# Equal-cost check for unknown accounts (never a usable account password).
DUMMY_HASH = password_hash(secrets.token_urlsafe(32))
