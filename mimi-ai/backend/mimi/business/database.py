"""SQLite unit of work. A connection/transaction is never shared between requests."""
from contextlib import closing, contextmanager
from pathlib import Path
import sqlite3
from threading import Lock


class Database:
    def __init__(self, path):
        self.path = Path(path)
        self._ready = False
        self._lock = Lock()

    def connect(self):
        connection = sqlite3.connect(self.path, timeout=15)
        connection.row_factory = sqlite3.Row
        connection.execute('PRAGMA foreign_keys = ON')
        return connection

    def initialize(self):
        with self._lock:
            if self._ready:
                return
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with closing(self.connect()) as connection:
                connection.execute('PRAGMA journal_mode = WAL')
                connection.execute('BEGIN EXCLUSIVE')
                try:
                    connection.execute('CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY)')
                    applied = {row[0] for row in connection.execute('SELECT version FROM schema_migrations')}
                    for migration in sorted((Path(__file__).parent / 'migrations').glob('*.sql')):
                        if migration.name not in applied:
                            # Individual statements keep DDL + version in ONE atomic transaction.
                            for statement in migration.read_text(encoding='utf-8').split(';'):
                                if statement.strip():
                                    connection.execute(statement)
                            connection.execute('INSERT INTO schema_migrations VALUES (?)', (migration.name,))
                    connection.commit()
                except Exception:
                    connection.rollback()
                    raise
            self._ready = True

    @contextmanager
    def transaction(self, write=False):
        self.initialize()
        connection = self.connect()
        try:
            connection.execute('BEGIN IMMEDIATE' if write else 'BEGIN')
            yield connection
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()
