export type Severity = "critical" | "high" | "medium" | "low";

export interface Finding {
  ruleId: string;
  title: string;
  severity: Severity;
  line: number;
  snippet: string;
  fix: string;
  file?: string;
}

interface Rule {
  id: string;
  title: string;
  severity: Severity;
  pattern: RegExp;
  fix: string;
}

const RULES: Rule[] = [
  { id: "aws-key", title: "AWS access key in code", severity: "critical", pattern: /AKIA[0-9A-Z]{16}/, fix: "Revoke the key and load it from a secret store or environment variable." },
  { id: "private-key", title: "Private key in code", severity: "critical", pattern: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, fix: "Remove the key, rotate it, and keep it out of source control." },
  { id: "hardcoded-secret", title: "Hard-coded password or token", severity: "high", pattern: /(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*["'][^"']{6,}["']/i, fix: "Move the value to an environment variable or secret manager." },
  { id: "sql-injection", title: "Possible SQL injection", severity: "high", pattern: /(SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(\+\s*\w|\$\{|%s|"\s*\+|'\s*\+|f["'])/i, fix: "Use parameterized queries instead of building SQL from strings." },
  { id: "eval", title: "Dynamic code execution", severity: "high", pattern: /\b(eval|exec)\s*\(|new Function\s*\(/, fix: "Avoid evaluating strings as code; parse data explicitly." },
  { id: "command-injection", title: "Shell command built from input", severity: "high", pattern: /(child_process|os\.system|subprocess\.(call|run|Popen)).*(shell\s*=\s*True|\+|\$\{)/, fix: "Pass arguments as a list and never run a shell with user input." },
  { id: "xss", title: "Unsafe HTML injection", severity: "medium", pattern: /(innerHTML\s*=|dangerouslySetInnerHTML|document\.write\s*\()/, fix: "Render text safely or sanitize HTML before inserting it." },
  { id: "weak-hash", title: "Weak hashing algorithm", severity: "medium", pattern: /\b(md5|sha1)\b/i, fix: "Use SHA-256 or better, and bcrypt/argon2 for passwords." },
  { id: "insecure-http", title: "Unencrypted HTTP URL", severity: "low", pattern: /["']http:\/\/(?!localhost|127\.0\.0\.1)/, fix: "Use https:// for external requests." },
  { id: "tls-disabled", title: "TLS verification turned off", severity: "high", pattern: /(verify\s*=\s*False|rejectUnauthorized\s*:\s*false)/, fix: "Keep certificate verification on." },
];

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];

export function scanCode(code: string, file?: string): Finding[] {
  const findings: Finding[] = [];
  code.split("\n").forEach((text, i) => {
    for (const rule of RULES) {
      if (rule.pattern.test(text)) {
        findings.push({ ruleId: rule.id, title: rule.title, severity: rule.severity, line: i + 1, snippet: text.trim().slice(0, 160), fix: rule.fix, ...(file ? { file } : {}) });
      }
    }
  });
  return sortFindings(findings);
}

export function sortFindings(findings: Finding[]): Finding[] {
  return findings.sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || a.line - b.line);
}

const WEIGHTS: Record<Severity, number> = { critical: 40, high: 20, medium: 8, low: 3 };

/** 100 = no findings; each finding subtracts its severity weight, floored at 0. */
export function riskScore(findings: Finding[]): number {
  return Math.max(0, 100 - findings.reduce((s, f) => s + WEIGHTS[f.severity], 0));
}

/** Pull readable text runs (4+ printable chars) out of a binary file so it can be pattern-scanned. */
export function extractStrings(bytes: Uint8Array): string {
  const lines: string[] = [];
  let cur = "";
  for (const b of bytes) {
    if (b >= 32 && b < 127) cur += String.fromCharCode(b);
    else {
      if (cur.length >= 4) lines.push(cur);
      cur = "";
    }
  }
  if (cur.length >= 4) lines.push(cur);
  return lines.join("\n");
}
