// Fails when this public repository, or a commit message, branch name or pull request text
// about to be published with it, holds a reference that belongs only in internal material:
// cloud account IDs and ARNs, hosts other than the public ones, internal link domains,
// staff email addresses, ticket keys and credentials.
//
//   node scripts/public-check.mjs                    every file git tracks (CI, pre-commit)
//   node scripts/public-check.mjs --staged           the files staged for commit
//   node scripts/public-check.mjs --text <file|->    a commit message, branch name or PR text
//
// The patterns here are generic on purpose: this file is public, so it names no internal
// value. Concrete terms (organization names, internal identifiers) come from an optional
// deny-list, one regular expression per line, read from the file named by
// PUBLIC_CHECK_DENYLIST or from the PUBLIC_CHECK_DENYLIST_TEXT variable (a CI secret).
// A finding prints the file, line and rule only, never the matched text, so CI logs do not
// repeat what was caught.
//
// Some references cannot be caught by a pattern (people's names, server internals, what a
// screenshot shows): read the diff too.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const PUBLIC_HOSTS = new Set(['aurascape.ai', 'www.aurascape.ai', 'plugin.aurascape.io']);
const PUBLIC_EMAILS = new Set(['support@aurascape.ai']);
const PUBLIC_REPO = 'aurascapepublic/aurascape-ai-plugin';

// The one exception: the address of the MCP server this release connects to. It may appear only
// in the files below, and only as this exact URL; the host alone, or any other host like it,
// still fails. Remove the exception when the release moves to plugin.aurascape.io.
const ALLOWED_URL = 'https://plugin.stg.aurascape.io/api/plugin/mcp';
const ALLOWED_URL_FILES = [
    /^\.mcp\.json$/,                         // the Claude plugin's MCP configuration
    /^mcp\.json$/,                            // the portable package's MCP configuration
    /^skills\/[^/]+\/agents\/openai\.yaml$/,   // the MCP server each skill declares
    /^README\.md$/,                           // "What the plugin runs, sends and stores"
    /^docs\/[^/]+\.md$/,                      // the user guide, where a connector needs the URL
    /^scripts\/public-check\.mjs$/,           // this file
];

// [rule, regex, optional filter returning true when a match is allowed]
const RULES = [
    ['cloud account ID (12 digits)', /(?<![\w.-])\d{12}(?![\w.-])/g],
    ['cloud resource name (ARN)', /\barn:aws[a-z-]*:/gi],
    ['access key or token', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bxox[abprs]-[A-Za-z0-9-]{10,}|\bsk-[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
    ['secret assignment', /\b(?:password|passwd|secret|api[_-]?key|client[_-]?secret)\s*[:=]\s*["'][^"'\s]{6,}["']/gi],
    ['non-public Aurascape host', /\b(?:[a-z0-9-]+\.)*aurascape\.(?:io|ai|com|net|dev|cloud)\b/gi, (m) => PUBLIC_HOSTS.has(m.toLowerCase())],
    ['Aurascape email other than support', /\b[A-Za-z0-9._%+-]+@aurascape\.(?:ai|io|com)\b/gi, (m) => PUBLIC_EMAILS.has(m.toLowerCase())],
    ['internal link domain', /\b(?:[a-z0-9-]+\.)*(?:slack\.com|atlassian\.net|atlassian\.com|sharepoint\.com|onedrive\.live\.com|1drv\.ms|notion\.so|zoom\.us)\b/gi],
    ['Claude link to a private page', /\bclaude\.ai\/(?:artifact|public\/artifacts|chat|project|code|customize|share)\b/gi],
    ['link to an Aurascape repository other than this one', /\bgithub\.com\/aurascape(?:public)?\/[A-Za-z0-9_.-]+/gi, (m) => m.toLowerCase().replace(/\.git$/, '').endsWith(PUBLIC_REPO)],
    ['ticket key', /\b[A-Z][A-Z\d]{1,9}-\d{1,6}\b/g, (m) => /^(?:SHA|UTF|ISO|RFC|LICENSE|ES|X|CVE|TLS|HTTP|CSS|IEC|AES|RSA|ECDSA|FIPS|IPV|P|H|W3C)-/.test(m)],
];

function denyList() {
    const raw = process.env.PUBLIC_CHECK_DENYLIST
        ? existsSync(process.env.PUBLIC_CHECK_DENYLIST) ? readFileSync(process.env.PUBLIC_CHECK_DENYLIST, 'utf8') : null
        : process.env.PUBLIC_CHECK_DENYLIST_TEXT ?? '';
    if (raw === null) {
        console.error(`✗ PUBLIC_CHECK_DENYLIST names a file that does not exist`);
        process.exit(2);
    }
    return raw.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
        .map((l, i) => [`internal deny-list entry ${i + 1}`, new RegExp(l, 'gi')]);
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const BINARY = /\.(?:png|jpe?g|gif|webp|ico|zip|pdf)$/i;

function scan(name, text, rules, findings, allowUrl = false) {
    text.split('\n').forEach((line, i) => {
        if (allowUrl) line = line.split(ALLOWED_URL).join('');
        for (const [rule, re, allowed] of rules) {
            for (const m of line.matchAll(re)) {
                if (!allowed?.(m[0])) findings.push(`${name}:${i + 1}: ${rule}`);
            }
        }
    });
}

const args = process.argv.slice(2);
const rules = [...RULES, ...denyList()];
const findings = [];

if (args[0] === '--text') {
    const src = args[1] ?? '-';
    scan(src === '-' ? 'text' : src, readFileSync(src === '-' ? 0 : src, 'utf8'), rules, findings);
} else {
    const staged = args[0] === '--staged';
    const files = (staged ? git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z') : git('ls-files', '-z'))
        .split('\0').filter(Boolean);
    for (const file of files) {
        // A file's name is published too.
        scan(`${file} (path)`, file, rules, findings);
        if (BINARY.test(file)) continue; // images: check by eye
        const text = staged ? git('show', `:${file}`) : readFileSync(file, 'utf8');
        scan(file, text, rules, findings, ALLOWED_URL_FILES.some((re) => re.test(file)));
    }
}

if (findings.length) {
    for (const f of findings) console.error(`✗ ${f}`);
    console.error(`${findings.length} internal reference(s). Move the material to the internal repository, or rewrite it.`);
    process.exit(1);
}
console.log('✓ no internal references found');
