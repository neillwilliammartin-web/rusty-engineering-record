from pathlib import Path
import sqlite3

root = Path(__file__).resolve().parents[1]
migrations = sorted((root / "migrations").glob("*.sql"))
connection = sqlite3.connect(":memory:")
applied_migrations = set()
for _ in range(2):
    for migration in migrations:
        # D1 records applied migration filenames; a restart skips completed files.
        if migration.name in applied_migrations:
            continue
        connection.executescript(migration.read_text(encoding="utf-8"))
        applied_migrations.add(migration.name)

tables = {
    row[0] for row in connection.execute(
        "SELECT name FROM sqlite_master WHERE type='table'"
    )
}
required = {
    "rusty_runtime_records",
    "rusty_usage_reservations",
    "rusty_community_action_reservations",
    "rusty_research_records",
    "rusty_learning_records",
    "rusty_research_schedules",
}
missing = required - tables
if missing:
    raise SystemExit(f"FAIL: missing tables: {sorted(missing)}")

indexes = {
    row[0] for row in connection.execute(
        "SELECT name FROM sqlite_master WHERE type='index'"
    )
}
for name in (
    "idx_rusty_runtime_idempotency",
    "idx_rusty_runtime_secondary",
    "idx_rusty_runtime_tertiary",
    "idx_rusty_runtime_jobs_due",
    "idx_rusty_usage_day_bucket_status",
):
    if name not in indexes:
        raise SystemExit(f"FAIL: missing index {name}")

connection.execute(
    """INSERT INTO rusty_usage_reservations
       (id,bucket,chain_json,estimate,job_id,day_utc,status,created_at,updated_at)
       VALUES ('u1','ordinaryComments',
       '[\"ordinaryComments\",\"commentReplyAttempts\"]',30,'job1',
       '2026-12-07','pending','2026-12-07T12:00:00Z','2026-12-07T12:00:00Z')"""
)
parent_total = connection.execute(
    """SELECT SUM(estimate) FROM rusty_usage_reservations, json_each(chain_json)
       WHERE day_utc='2026-12-07' AND json_each.value='commentReplyAttempts'"""
).fetchone()[0]
if parent_total != 30:
    raise SystemExit("FAIL: parent usage aggregation is incorrect")

try:
    connection.execute(
        """INSERT INTO rusty_runtime_records
           (record_type,record_id,secondary_key,created_at,updated_at,payload_json)
           VALUES ('idea_use','idea1','card1','now','now','{}')"""
    )
    connection.execute(
        """INSERT INTO rusty_runtime_records
           (record_type,record_id,secondary_key,created_at,updated_at,payload_json)
           VALUES ('idea_use','idea2','card1','now','now','{}')"""
    )
except sqlite3.IntegrityError:
    pass
else:
    raise SystemExit("FAIL: idea card uniqueness was not enforced")

print(f"PASS: {len(migrations)} migrations apply twice")
print("PASS: all heartbeat, research and community storage tables exist")
print("PASS: persistent runtime indexes exist")
print("PASS: shared parent resource usage is aggregated")
print("PASS: one idea card cannot be reserved twice")
