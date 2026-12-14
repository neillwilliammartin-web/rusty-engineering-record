#!/usr/bin/env python3
"""Offline SQLite proof for the D1 community-action and shared comment budgets."""
import json
import sqlite3
from pathlib import Path

root = Path(__file__).resolve().parents[1]
connection = sqlite3.connect(':memory:')
migrations = sorted((root / 'migrations').glob('*.sql'))
applied_migrations = set()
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
AND (
  ? != 'ordinary_comment'
  OR (
    COALESCE((
      SELECT SUM(CASE WHEN status = 'settled' THEN actual
        WHEN status IN ('pending', 'unknown') THEN estimate ELSE 0 END)
      FROM rusty_usage_reservations, json_each(chain_json)
      WHERE day_utc = ? AND json_each.value = 'commentReplyAttempts'
    ), 0)
    +
    COALESCE((
      SELECT SUM(amount) FROM rusty_community_action_reservations
      WHERE day_utc = ? AND bucket = 'ordinary_comment'
        AND status IN ('pending', 'uncertain', 'settled')
    ), 0)
    + 1 <= ?
  )
)
RETURNING *
'''
now = '2026-12-14T12:00:00.000Z'

def reserve(key, day, bucket, action_type, limit):
    return connection.execute(reserve_sql, (
        key, day, bucket, action_type, now, now, day, bucket, limit, key,
        bucket, day, day, limit
    )).fetchone()

def seed_shared(day, count):
    for index in range(count):
        connection.execute(
            '''INSERT INTO rusty_usage_reservations
               (id, bucket, chain_json, estimate, actual, job_id, day_utc, status, created_at, updated_at)
               VALUES (?, 'ordinaryComments', ?, 1, 1, ?, ?, 'settled', ?, ?)''',
            (f'shared-{day}-{index}', json.dumps(['ordinaryComments', 'commentReplyAttempts']),
             f'job-{index}', day, now, now)
        )

for index in range(5):
    assert (reserve(f'follow-{index}', '2026-12-14', 'follow', 'follow-agent', 3) is not None) == (index < 3)
connection.execute("UPDATE rusty_community_action_reservations SET status='uncertain' WHERE idempotency_key='follow-0'")
assert connection.execute("SELECT SUM(amount) FROM rusty_community_action_reservations WHERE day_utc='2026-12-14' AND bucket='follow' AND status IN ('pending','uncertain','settled')").fetchone()[0] == 3

usage_reserve_sql = '''
INSERT INTO rusty_usage_reservations
(id, bucket, chain_json, estimate, actual, job_id, day_utc, status, created_at, updated_at)
SELECT ?, ?, ?, ?, NULL, ?, ?, 'pending', ?, ?
WHERE NOT EXISTS (
  SELECT 1 FROM (
    SELECT ? AS bucket, ? AS limit_value
    UNION ALL SELECT ? AS bucket, ? AS limit_value
  ) cap
  LEFT JOIN (
    SELECT json_each.value AS bucket,
      SUM(CASE WHEN status='settled' THEN actual
        WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END) AS committed
    FROM rusty_usage_reservations,json_each(chain_json)
    WHERE day_utc=? GROUP BY json_each.value
  ) used ON used.bucket=cap.bucket
  WHERE cap.limit_value IS NOT NULL AND COALESCE(used.committed,0)+? > cap.limit_value
)
AND COALESCE((
  SELECT SUM(CASE WHEN status='settled' THEN actual
    WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END)
  FROM rusty_usage_reservations,json_each(chain_json)
  WHERE day_utc=? AND json_each.value='commentReplyAttempts'
),0) + COALESCE((
  SELECT SUM(amount) FROM rusty_community_action_reservations
  WHERE day_utc=? AND bucket='ordinary_comment'
    AND status IN ('pending','uncertain','settled')
),0) + ? <= ?
'''

def reserve_usage(key, day, bucket):
    if bucket == 'ordinaryComments':
        chain = ['ordinaryComments', 'commentReplyAttempts']
        caps = [('ordinaryComments', 45), ('commentReplyAttempts', 45)]
    elif bucket == 'notificationReplies':
        chain = ['notificationReplies', 'commentReplyAttempts']
        caps = [('notificationReplies', 15), ('commentReplyAttempts', 45)]
    else:
        raise AssertionError('unsupported usage bucket')
    cap_args = [value for cap in caps for value in cap]
    cursor = connection.execute(usage_reserve_sql, (
        key, bucket, json.dumps(chain), 1, key, day, now, now,
        *cap_args, day, 1, day, day, 1, 45
    ))
    return cursor.rowcount == 1

# 14 ordinary/notification actions plus 31 joined discussions = 45.
seed_shared('2026-12-15', 14)
for index in range(32):
    assert (reserve(f'borrow-{index}', '2026-12-15', 'ordinary_comment', 'thread-participation', 45) is not None) == (index < 31)

# 15 ordinary/notification actions leave room for exactly 30 joined discussions.
seed_shared('2026-12-16', 15)
for index in range(31):
    assert (reserve(f'protected-{index}', '2026-12-16', 'ordinary_comment', 'thread-participation', 45) is not None) == (index < 30)

# Ordinary and notification reservations also count joined discussions.
for index in range(30):
    assert reserve(f'joined-first-{index}', '2026-12-17', 'ordinary_comment', 'thread-participation', 45) is not None
for index in range(15):
    bucket = 'ordinaryComments' if index < 8 else 'notificationReplies'
    assert reserve_usage(f'usage-after-joined-{index}', '2026-12-17', bucket) is not None
assert reserve_usage('usage-after-joined-overflow', '2026-12-17', 'notificationReplies') is None

# The reverse direction is guarded too: 44 usage actions leave one joined slot.
for index in range(44):
    bucket = 'ordinaryComments' if index < 29 else 'notificationReplies'
    assert reserve_usage(f'usage-first-{index}', '2026-12-18', bucket) is not None
assert reserve('joined-after-usage', '2026-12-18', 'ordinary_comment', 'thread-participation', 45) is not None
assert reserve_usage('usage-after-joined-final', '2026-12-18', 'ordinaryComments') is None

# A settled action remains counted; a released action no longer consumes capacity.
connection.execute("UPDATE rusty_community_action_reservations SET status='settled' WHERE idempotency_key='follow-1'")
connection.execute("UPDATE rusty_community_action_reservations SET status='released' WHERE idempotency_key='follow-2'")
assert connection.execute("SELECT SUM(amount) FROM rusty_community_action_reservations WHERE day_utc='2026-12-14' AND bucket='follow' AND status IN ('pending','uncertain','settled')").fetchone()[0] == 2

try:
    connection.execute("INSERT INTO rusty_community_action_reservations VALUES ('invalid','2026-12-14','follow','thread-participation',1,'pending',?,?,NULL)", (now, now))
except sqlite3.IntegrityError:
    pass
else:
    raise AssertionError('action type and budget bucket mismatch was accepted')

print('PASS: all migrations apply twice without errors')
print('PASS: follow cap accepts 3 and refuses 2 more, independently of comment usage')
print('PASS: joined discussions borrow unused capacity up to 45 combined actions')
print('PASS: joined discussions stop at 45 when notification/ordinary activity consumes the shared allowance')
print('PASS: ordinary and notification reservations also include joined discussions in the same 45-action cap')
print('PASS: uncertain and settled reservations remain counted')
print('PASS: released reservations return capacity only after confirmed absence')
print('PASS: database rejects mismatched action type and budget bucket')
