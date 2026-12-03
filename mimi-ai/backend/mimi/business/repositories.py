"""Only this layer knows SQL/table layouts; services own decisions."""
import json
from .entities import Account, Address, Reminder, Order


class Accounts:
    def __init__(self, connection):
        self.db = connection

    def get(self, account_id):
        row = self.db.execute('SELECT * FROM accounts WHERE id = ?', (account_id,)).fetchone()
        return Account(**dict(row)) if row else None

    def by_phone(self, phone):
        row = self.db.execute('SELECT * FROM accounts WHERE phone = ?', (phone,)).fetchone()
        return Account(**dict(row)) if row else None

    def create(self, account):
        self.db.execute('INSERT INTO accounts (id, phone, password_hash, created_at) VALUES (?, ?, ?, ?)',
                        (account.id, account.phone, account.password_hash, account.created_at))

    def profile(self, account_id, name, email):
        self.db.execute('UPDATE accounts SET name = ?, email = ? WHERE id = ?', (name, email, account_id))

    def consent(self, account_id, version, at):
        self.db.execute('UPDATE accounts SET consent_version = ?, consent_at = ? WHERE id = ?',
                        (version, at, account_id))

    def default_address(self, account_id, address_id):
        self.db.execute('UPDATE accounts SET default_address_id = ? WHERE id = ?', (address_id, account_id))

    def delete(self, account_id):
        # Break the circular account/default-address relationship before cascade.
        self.default_address(account_id, None)
        self.db.execute('DELETE FROM accounts WHERE id = ?', (account_id,))


class Addresses:
    def __init__(self, connection):
        self.db = connection

    def list(self, owner):
        return [Address(**dict(row)) for row in self.db.execute(
            'SELECT * FROM addresses WHERE account_id = ? ORDER BY rowid', (owner,))]

    def get(self, owner, item_id):
        row = self.db.execute('SELECT * FROM addresses WHERE account_id = ? AND id = ?',
                              (owner, item_id)).fetchone()
        return Address(**dict(row)) if row else None

    def belongs_to_other(self, owner, item_id):
        return self.db.execute('SELECT 1 FROM addresses WHERE id=? AND account_id<>?',
                               (item_id, owner)).fetchone() is not None

    def save(self, address):
        values = (address.label, address.detail, address.area, address.latitude,
                  address.longitude, address.accuracy, address.id, address.account_id)
        if self.get(address.account_id, address.id):
            self.db.execute('UPDATE addresses SET label=?, detail=?, area=?, latitude=?, longitude=?, accuracy=? '
                            'WHERE id=? AND account_id=?', values)
        else:
            self.db.execute('INSERT INTO addresses '
                            '(label,detail,area,latitude,longitude,accuracy,id,account_id) VALUES (?,?,?,?,?,?,?,?)', values)

    def delete(self, owner, item_id):
        self.db.execute('DELETE FROM addresses WHERE account_id=? AND id=?', (owner, item_id))


class Sessions:
    def __init__(self, connection):
        self.db = connection

    def create(self, token_hash, owner, expiry, at):
        self.db.execute('DELETE FROM sessions WHERE expires_at <= ?', (at,))
        # Keep at most five sessions per account, removing the oldest first.
        self.db.execute('DELETE FROM sessions WHERE token_hash IN '
                        '(SELECT token_hash FROM sessions WHERE account_id=? ORDER BY expires_at DESC LIMIT -1 OFFSET 4)',
                        (owner,))
        self.db.execute('INSERT INTO sessions VALUES (?, ?, ?)', (token_hash, owner, expiry))

    def owner(self, token_hash, at):
        row = self.db.execute('SELECT account_id FROM sessions WHERE token_hash=? AND expires_at>?',
                              (token_hash, at)).fetchone()
        return row['account_id'] if row else None

    def delete(self, token_hash):
        self.db.execute('DELETE FROM sessions WHERE token_hash=?', (token_hash,))

    def attempt(self, scope, at, expiry, limit):
        row = self.db.execute('SELECT * FROM auth_attempts WHERE scope=?', (scope,)).fetchone()
        if row and row['resets_at'] > at:
            if row['attempts'] >= limit:
                return False
            self.db.execute('UPDATE auth_attempts SET attempts=attempts+1 WHERE scope=?', (scope,))
        else:
            self.db.execute('DELETE FROM auth_attempts WHERE resets_at<=?', (at,))
            self.db.execute('INSERT OR REPLACE INTO auth_attempts VALUES (?, 1, ?)', (scope, expiry))
        return True


class Reminders:
    def __init__(self, connection):
        self.db = connection

    def get(self, owner, item_id):
        row = self.db.execute('SELECT * FROM reminders WHERE account_id=? AND id=?', (owner, item_id)).fetchone()
        return Reminder(**(dict(row) | {'done': bool(row['done'])})) if row else None

    def list(self, owner, limit, offset):
        return [Reminder(**(dict(row) | {'done': bool(row['done'])})) for row in self.db.execute(
            'SELECT * FROM reminders WHERE account_id=? ORDER BY at, id LIMIT ? OFFSET ?', (owner, limit, offset))]

    def upcoming(self, owner, since, limit=100):
        return [Reminder(**(dict(row) | {'done': bool(row['done'])})) for row in self.db.execute(
            'SELECT * FROM reminders WHERE account_id=? AND done=0 AND COALESCE(end_at, at)>=? '
            'ORDER BY at, id LIMIT ?', (owner, since, limit))]

    def save(self, item):
        self.db.execute('INSERT INTO reminders (id, account_id, text, at, done, end_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE '
                        'SET text=excluded.text, at=excluded.at, done=excluded.done, end_at=excluded.end_at WHERE account_id=excluded.account_id',
                        (item.id, item.account_id, item.text, item.at, item.done, item.end_at))

    def delete(self, owner, item_id):
        self.db.execute('DELETE FROM reminders WHERE account_id=? AND id=?', (owner, item_id))


class Orders:
    def __init__(self, connection):
        self.db = connection

    @staticmethod
    def entity(row):
        return Order(**(dict(row) | {'snapshot': json.loads(row['snapshot'])})) if row else None

    def get(self, owner, item_id):
        return self.entity(self.db.execute('SELECT * FROM orders WHERE account_id=? AND id=?',
                                           (owner, item_id)).fetchone())

    def by_key(self, owner, key):
        return self.entity(self.db.execute('SELECT * FROM orders WHERE account_id=? AND idempotency_key=?',
                                           (owner, key)).fetchone())

    def list(self, owner, kind, limit, offset):
        return [self.entity(row) for row in self.db.execute(
            'SELECT * FROM orders WHERE account_id=? AND (? IS NULL OR kind=?) '
            'ORDER BY created_at DESC, id LIMIT ? OFFSET ?', (owner, kind, kind, limit, offset))]

    def create(self, item):
        self.db.execute('INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                        (item.id, item.account_id, item.kind, item.status, item.amount,
                         json.dumps(item.snapshot, ensure_ascii=False), item.created_at, item.scheduled_at,
                         item.cancelled_at, item.idempotency_key, item.request_hash))

    def cancel(self, owner, item_id, at):
        self.db.execute("UPDATE orders SET status='cancelled', cancelled_at=? WHERE account_id=? AND id=?",
                        (at, owner, item_id))
        self.db.execute('DELETE FROM sandbox_seat_claims WHERE order_id=?', (item_id,))

    def claims(self, resource):
        return [row[0] for row in self.db.execute('SELECT seat FROM sandbox_seat_claims WHERE resource=?', (resource,))]

    def claim(self, resource, seats, order_id):
        self.db.executemany('INSERT INTO sandbox_seat_claims VALUES (?, ?, ?)',
                            [(resource, seat, order_id) for seat in seats])
