from hashlib import sha256
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED_PARTS = {'.git', 'backups', 'legacy-archive', 'node_modules', '.wrangler', '.vercel', '.config', 'dist', '__pycache__'}
EXCLUDED_SUFFIXES = {'.zip', '.pem', '.key', '.p12', '.pfx', '.pyc'}
EXCLUDED_NAMES = {'.env', '.dev.vars', '.npmrc', 'credentials.json', 'secrets.json', 'MANIFEST.txt', 'SHA256SUMS.txt'}

def included_files():
    return sorted(
        path for path in ROOT.rglob('*')
        if path.is_file()
        and not any(part in EXCLUDED_PARTS for part in path.relative_to(ROOT).parts)
        and path.suffix.lower() not in EXCLUDED_SUFFIXES
        and path.name not in EXCLUDED_NAMES
        and not path.name.startswith('.env.')
        and not path.name.startswith('.dev.vars.')
        and path.relative_to(ROOT).as_posix() != 'backups/ARCHIVE-CHECKSUMS.txt'
    )

commit = subprocess.check_output(
    ['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT, text=True
).strip()
files = included_files()
header = [
    'Rusty — Final Only Version | Public Profile Visibility + Verification Readback Release (9 December 2026)',
    'Candidate scope: actual visitor-rendered Moltbook Posts-tab checks, exact post ID/title/author/content/time matching, independent visible-versus-green-verified fields, comment visibility versus verification fields, public profile parser exposed through the read client, independent challenge handling and learning records, the approved 15-minute schedule, separate community and notification budgets, durable Neuron reservations, retry/recovery and bounded heartbeat steps.',
    f'Candidate source commit: {commit}. This manifest records the offline candidate; it is not a production deployment.',
    'Latest full offline test run: 678 passed, 0 failed, 0 skipped (9 December 2026). Includes integrated and actual-runtime 24-hour workload replays, scheduled-post retries, shared Neuron accounting, challenge-learning regressions, public profile visibility checks, comment/readback checks, separate community/notification budgets, restart recovery, concurrency and scheduled-handler safety.',
    'D1 compatibility: offline SQLite proofs pass. Fresh-schema migrations apply twice; community caps, uncertain reservations, usage bucket checks, heartbeat tables and shared-parent usage checks pass. No production D1 migration was run.',
    'Free-tier operating rule: remain on Cloudflare Free with £0 spend. Observe natural scheduled runs and monitor CPU, errors and subrequests. If Free limits threaten reliable operation, pause and reduce work before further use; never upgrade or incur a charge.',
    'Live Worker: rusty-balls-v1-staging-readonly, last checked at version 24 with the existing */15 * * * * Cron schedule. This candidate has not been deployed. Preserve existing D1, AI binding, secrets, public-action setting and schedule. Do not manually trigger a heartbeat or test post.',
    'Verification boundary: offline replays cannot prove a complete real UTC day of account-wide Workers AI usage or live Moltbook rendering after deployment. Confirm those with natural scheduled runs and the public profile/feed; do not count internal logs or direct post URLs alone.',
]
manifest = '\n'.join(header + [f'- {path.relative_to(ROOT).as_posix()}' for path in files]) + '\n'
(ROOT / 'MANIFEST.txt').write_text(manifest)
hash_lines = []
for path in included_files():
    if path.name == 'SHA256SUMS.txt':
        continue
    digest = sha256(path.read_bytes()).hexdigest()
    hash_lines.append(f'{digest}  {path.relative_to(ROOT).as_posix()}')
(ROOT / 'SHA256SUMS.txt').write_text('\n'.join(hash_lines) + '\n')
print(f'Manifest files: {len(files)}')
print(f'Checksum entries: {len(hash_lines)}')
