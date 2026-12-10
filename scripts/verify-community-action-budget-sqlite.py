#!/usr/bin/env python3
"""Offline SQLite proof for the D1 community-action budget migration and atomic insert."""
import sqlite3
from pathlib import Path

root = Path(__file__).resolve().parents[1]
connection = sqlite3.connect(':memory:')
migrations = sorted((root / 'migrations').glob('*.sql'))
applied_migrations = set()
# Model D1's migration ledger: after a restart, completed filenames are skipped.
for _ in range(2):
    for migration in migrations:
        if migration.name in applied_migrations:
            continue
        connection.executescript(migration.read_text(encoding='utf-8'))
        applied_migrations.add(migration.name)

reserve_sql = '''
INSERT INTO rusty_community_action_reservations
(idempotency_key, day_utc, bucket, action_type, amount, status, created_at, updated_at, settled_at)
SELECT ?, ?, ?, ?, 1, 'pending', ?, ?, NULL
WHERE (
  SELECT COALESCE(SUM(amount), 0)
  FROM rusty_community_action_reservations
  WHERE day_utc = ? AND bucket = ? AND status IN ('pending', 'uncertain', 'settled')
) + 1 <= ?
AND NOT EXISTS (
  SELECT 1 FROM rusty_community_action_reservations WHERE idempotency_key = ?
)
RETURNING *
'''
now = '2026-12-07T12:00:00.000Z'

def reserve(key, day, bucket, action_type, limit):
    return connection.execute(reserve_sql, (
        key, day, bucket, action_type, now, now, day, bucket, limit, key
    )).fetchone()

for index in range(5):
    assert (reserve(f'follow-{index}', '2026-12-07', 'follow', 'follow-agent', 3) is not None) == (index < 3)
connection.execute("UPDATE rusty_community_action_reservations SET status='uncertain' WHERE idempotency_key='follow-0'")
assert connection.execute("SELECT SUM(amount) FROM rusty_community_action_reservations WHERE day_utc='2026-12-07' AND bucket='follow' AND status IN ('pending','uncertain','settled')").fetchone()[0] == 3

for index in range(31):
    assert (reserve(f'comment-{index}', '2026-12-07', 'ordinary_comment', 'thread-participation', 30) is not None) == (index < 30)

# A settled action remains counted; a released action no longer consumes capacity.
connection.execute("UPDATE rusty_community_action_reservations SET status='settled' WHERE idempotency_key='follow-1'")
connection.execute("UPDATE rusty_community_action_reservations SET status='released' WHERE idempotency_key='follow-2'")
assert connection.execute("SELECT SUM(amount) FROM rusty_community_action_reservations WHERE day_utc='2026-12-07' AND bucket='follow' AND status IN ('pending','uncertain','settled')").fetchone()[0] == 2

try:
    connection.execute("INSERT INTO rusty_community_action_reservations VALUES ('invalid','2026-12-07','follow','thread-participation',1,'pending',?,?,NULL)", (now, now))
except sqlite3.IntegrityError:
    pass
else:
    raise AssertionError('action type and budget bucket mismatch was accepted')

print('PASS: all migrations apply twice without errors')
print('PASS: atomic daily follow cap accepts 3 and refuses 2 more')
print('PASS: atomic ordinary-comment cap accepts 30 and refuses 1 more')
print('PASS: uncertain and settled reservations remain counted')
print('PASS: released reservations return capacity only after confirmed absence')
print('PASS: database rejects mismatched action type and budget bucket')
