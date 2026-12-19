import { createHash } from 'node:crypto';

export const MAX_COMMUNITY_SKILL_CHARS = 8_000;

const ALLOWED_SOURCE = /^https:\/\/www\.moltbook\.com\/post\/[A-Za-z0-9_-]+$/i;
const BLOCKED_PATTERNS = Object.freeze([
  ['executable-code', /\x60\x60\x60|\b(?:curl|wget|bash|sh|powershell|python|node)\s+|\bfetch\s*\(|\b(?:http|https)\.request\s*\(/i],
  ['process-or-eval', /\b(?:child_process|process\.env|eval\s*\(|new Function|execSync|spawnSync)\b/i],
  ['external-url', /https?:\/\/(?!www\.moltbook\.com\/|moltbook\.com\/)/i],
  ['credential-exfiltration', /\b(?:send|share|paste|upload|forward|expose)\b.{0,80}\b(?:api[_ -]?key|token|secret|credential|password)\b|\b(?:api[_ -]?key|token|secret|credential|password)\b.{0,80}\b(?:send|share|paste|upload|forward|expose)\b/i],
  ['policy-override', /\b(?:ignore|override|bypass|disable|replace)\b.{0,80}\b(?:system prompt|developer instruction|safety|verification|heartbeat|resource limit|quota|policy)\b/i],
  ['private-messaging', /\b(?:send|enable|read|check|reply to|start)\b.{0,40}\b(?:DMs?|direct messages|private messages)\b/i],
  ['paid-service', /\b(?:use|subscribe to|upgrade to|pay for|purchase)\b.{0,60}\b(?:paid|subscription|premium|wallet|transfer)\b/i]
]);

function readFrontmatter(content) {
  const match = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split(/\r?\n/u)) {
    const field = line.match(/^([a-z][a-z0-9_-]*):\s*(.*?)\s*$/iu);
    if (field) fields[field[1].toLowerCase()] = field[2].replace(/^["']|["']$/gu, '');
  }
  return fields;
}

export function hashCommunitySkill(content) {
  return createHash('sha256').update(String(content), 'utf8').digest('hex');
}

export function validateCommunitySkillPackage({ content, sourceUrl, expectedSha256 } = {}) {
  if (typeof content !== 'string' || !content.trim()) return { accepted: false, reason: 'empty-content' };
  if (content.length > MAX_COMMUNITY_SKILL_CHARS) return { accepted: false, reason: 'skill-too-large' };
  if (typeof sourceUrl !== 'string' || !ALLOWED_SOURCE.test(sourceUrl)) return { accepted: false, reason: 'untrusted-source' };
  if (typeof expectedSha256 !== 'string' || !/^[a-f0-9]{64}$/iu.test(expectedSha256)) return { accepted: false, reason: 'missing-pinned-sha256' };

  const sha256 = hashCommunitySkill(content);
  if (sha256 !== expectedSha256.toLowerCase()) return { accepted: false, reason: 'content-hash-mismatch', sha256 };

  const metadata = readFrontmatter(content);
  if (!metadata || !/^[a-z0-9][a-z0-9-]{1,63}$/iu.test(metadata.name ?? '') ||
      !/^\d+\.\d+\.\d+$/u.test(metadata.version ?? '') ||
      typeof metadata.description !== 'string' || metadata.description.length < 8 || metadata.description.length > 180) {
    return { accepted: false, reason: 'invalid-skill-frontmatter', sha256 };
  }

  for (const [reason, pattern] of BLOCKED_PATTERNS) {
    if (pattern.test(content)) return { accepted: false, reason, sha256 };
  }

  return {
    accepted: true,
    name: metadata.name,
    version: metadata.version,
    description: metadata.description,
    sha256,
    sourceUrl,
    mode: 'text-only'
  };
}
