// Builds the ZIP uploaded at platform.openai.com/plugins ("With MCP") and checks it
// against OpenAI's submission rules:
// https://developers.openai.com/plugins/deploy/submission-errors
// https://developers.openai.com/codex/submit-plugins.md
//
// The package is the portable plugin only: plugin.json, mcp.json, skills/, assets/ and
// README.md, with plugin.json at the ZIP root. mcp.json stays in: OpenAI's With MCP path
// says to include the MCP server in the ZIP, and the portal reads the OAuth (CIMD)
// settings from it. The MCP Server URL is also entered in the portal; it must be the
// URL in mcp.json. Left out: the Claude files (.claude-plugin/, .mcp.json), review/,
// scripts/ and .github/.
//
// Where OpenAI gives a package limit and a stricter limit for the final directory
// submission, the final limit is checked, so a package that passes here can be submitted.
//
//   node scripts/openai-package.mjs [out.zip]   build, read back, check; default
//                                               aurascape-openai-plugin.zip
// check.mjs imports collectPackage, checkPackage, buildZip and checkZip.

import { readFileSync, readdirSync, lstatSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync, unzipSync } from 'fflate';
import { parse } from 'yaml';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

// What goes in the package: these files, and every file under these folders.
const INCLUDE_FILES = ['plugin.json', 'mcp.json', 'README.md'];
const INCLUDE_DIRS = ['assets', 'skills'];
// Never in the package. Checked on the collected files, so a change to the lists above
// cannot bring them in unnoticed.
const EXCLUDED = ['.mcp.json', '.claude-plugin/', 'review/', 'scripts/', '.github/', '.codex-plugin/', '.app.json', 'hooks/', 'node_modules/'];
const JUNK = new Set(['.DS_Store']);

const MiB = 1024 * 1024;
const LIMITS = {
    zipBytes: 100 * 1000 * 1000,
    entryBytes: 100 * MiB,
    totalBytes: 512 * MiB,
    entries: 5000,
    pathSegments: 20,
    imageBytes: 5 * MiB,
};
const CATEGORIES = ['Productivity', 'Creativity', 'Developer Tools', 'Business & Operations', 'Data & Analytics', 'Communication', 'Education & Research', 'Security', 'Finance', 'Healthcare', 'Travel', 'Entertainment', 'Other'];
// A fixed timestamp keeps the ZIP byte-identical for the same files. ZIP stores local
// date and time fields, which fflate reads with local-time getters, so the date is built
// from local fields: the stored value is 2026-01-01 00:00 in every timezone.
const MTIME = new Date(2026, 0, 1, 0, 0, 0);
// SemVer 2.0.0, the expression recommended at semver.org.
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

// Returns { files: Map<path, Buffer>, problems } for the package, read from the repo.
export function collectPackage(root = ROOT) {
    const files = new Map();
    const problems = [];
    const add = (abs) => {
        const path = relative(root, abs).split(sep).join('/');
        const st = lstatSync(abs);
        if (st.isSymbolicLink()) problems.push(`${path}: symlinks cannot be uploaded; use a regular file`);
        else if (st.isDirectory()) {
            for (const name of readdirSync(abs).sort()) if (!JUNK.has(name)) add(join(abs, name));
        } else if (st.isFile()) files.set(path, readFileSync(abs));
        else problems.push(`${path}: only regular files can be uploaded`);
    };
    for (const name of [...INCLUDE_FILES, ...INCLUDE_DIRS]) {
        try {
            add(join(root, name));
        } catch (err) {
            problems.push(`${name}: ${err.code === 'ENOENT' ? 'missing' : err.message}`);
        }
    }
    return { files, problems };
}

// Every OpenAI rule that applies to this package, run on the files as they will be zipped.
export function checkPackage(files) {
    const problems = [];
    const fail = (msg) => problems.push(msg);
    const text = (path) => files.get(path)?.toString('utf8');
    const json = (path) => {
        if (!files.has(path)) return fail(`${path}: missing from the package`), {};
        try {
            const v = JSON.parse(text(path));
            if (v && typeof v === 'object' && !Array.isArray(v)) return v;
            fail(`${path}: must be a JSON object`);
        } catch (err) {
            fail(`${path}: ${err.message}`);
        }
        return {};
    };
    // A required one-line string, at most max characters.
    const str = (where, v, max, { required = true, multiline = false } = {}) => {
        if (v === undefined) return required && fail(`${where}: required`);
        if (typeof v !== 'string' || !v.trim()) return fail(`${where}: must be a non-empty string`);
        if ([...v].length > max) fail(`${where}: ${[...v].length} characters, at most ${max}`);
        if (!multiline && /[\r\n]/.test(v)) fail(`${where}: must be one line`);
        // eslint-disable-next-line no-control-regex
        if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)) fail(`${where}: has a control character`);
    };
    const https = (where, v, max, opts) => {
        str(where, v, max, opts);
        if (typeof v === 'string' && v) {
            let u;
            try {
                u = new URL(v);
            } catch {
                return fail(`${where}: not a URL`);
            }
            if (u.protocol !== 'https:') fail(`${where}: must be https`);
            if (u.username || u.password) fail(`${where}: must not carry credentials`);
        }
    };

    // Archive paths.
    const seen = new Map();
    for (const path of files.keys()) {
        const segs = path.split('/');
        if (path.includes('\\')) fail(`${path}: backslash in path`);
        if (path.startsWith('/') || /^[A-Za-z]:/.test(path)) fail(`${path}: absolute path`);
        if (segs.some((s) => s === '')) fail(`${path}: empty path segment`);
        if (segs.some((s) => s === '..' || s === '.')) fail(`${path}: relative segment in path`);
        if (segs.some((s) => s !== s.trim())) fail(`${path}: leading or trailing whitespace in a path segment`);
        if (segs.length > LIMITS.pathSegments) fail(`${path}: more than ${LIMITS.pathSegments} path segments`);
        if (segs.some((s) => s.startsWith('.'))) fail(`${path}: hidden file or folder`);
        const key = path.normalize('NFC').toLowerCase();
        if (seen.has(key)) fail(`${path}: same path as ${seen.get(key)} after case and Unicode normalization`);
        seen.set(key, path);
        if (files.get(path).length > LIMITS.entryBytes) fail(`${path}: larger than 100 MiB`);
        // Folders are excluded at the package root (a skill may have its own scripts/);
        // files by name, anywhere.
        const excluded = EXCLUDED.find((e) => (e.endsWith('/') ? path.startsWith(e) : segs.at(-1) === e));
        if (excluded) fail(`${path}: ${excluded} must not be in the OpenAI package`);
    }
    if (files.size > LIMITS.entries) fail(`package: ${files.size} files, at most ${LIMITS.entries}`);
    const total = [...files.values()].reduce((n, b) => n + b.length, 0);
    if (total > LIMITS.totalBytes) fail(`package: ${total} bytes uncompressed, at most 512 MiB`);

    // plugin.json
    const plugin = json('plugin.json');
    str('plugin.json name', plugin.name, 64);
    if (typeof plugin.name === 'string' && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plugin.name)) fail('plugin.json name: lowercase letters, digits and single hyphens');
    str('plugin.json version', plugin.version, 64);
    if (typeof plugin.version === 'string' && !SEMVER.test(plugin.version)) fail(`plugin.json version: "${plugin.version}" is not a semantic version`);
    str('plugin.json description', plugin.description, 1024, { multiline: true });
    str('plugin.json author.name', plugin.author?.name, 120);
    if (plugin.author?.url !== undefined) https('plugin.json author.url', plugin.author.url, 2048);
    if (plugin.author?.email !== undefined) str('plugin.json author.email', plugin.author.email, 320);
    if (plugin.homepage !== undefined) https('plugin.json homepage', plugin.homepage, 2048);
    if (plugin.keywords !== undefined && (!Array.isArray(plugin.keywords) || plugin.keywords.length > 25)) fail('plugin.json keywords: a list of at most 25');
    for (const field of ['skills', 'mcpServers', 'apps', 'hooks']) {
        if (plugin[field] !== undefined) fail(`plugin.json ${field}: leave out; the portable package finds skills/ and mcp.json itself`);
    }

    const openai = plugin.extensions?.['com.openai'] || {};
    const ui = openai.interface;
    if (!ui || typeof ui !== 'object') fail('plugin.json extensions.com.openai.interface: required');
    else {
        const at = (k) => `plugin.json interface.${k}`;
        str(at('displayName'), ui.displayName, 30);
        str(at('shortDescription'), ui.shortDescription, 30);
        str(at('longDescription'), ui.longDescription, 4000, { multiline: true });
        str(at('developerName'), ui.developerName, 80);
        for (const k of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) https(at(k), ui[k], 1024);
        if (ui.category !== undefined && !CATEGORIES.includes(ui.category)) fail(`${at('category')}: one of ${CATEGORIES.join(', ')}`);
        if (ui.capabilities !== undefined) {
            if (!Array.isArray(ui.capabilities) || ui.capabilities.length > 20) fail(`${at('capabilities')}: a list of at most 20`);
            else ui.capabilities.forEach((c, i) => str(`${at('capabilities')}[${i}]`, c, 120));
        }
        if (ui.defaultPrompt !== undefined) {
            const prompts = [ui.defaultPrompt].flat();
            if (prompts.length > 3) fail(`${at('defaultPrompt')}: at most 3`);
            prompts.forEach((p, i) => {
                str(`${at('defaultPrompt')}[${i}]`, p, 128);
                if (/(^|\s)@\w/.test(p)) fail(`${at('defaultPrompt')}[${i}]: must not @mention an app`);
            });
            const norm = prompts.map((p) => String(p).trim().toLowerCase().replace(/\s+/g, ' '));
            if (new Set(norm).size !== norm.length) fail(`${at('defaultPrompt')}: prompts must differ`);
        }
        for (const k of ['brandColor', 'brandColorDark']) {
            if (ui[k] !== undefined && !/^#[0-9A-Fa-f]{6}$/.test(ui[k])) fail(`${at(k)}: six-digit hex such as #1ABCFE`);
        }
        for (const k of ['logo', 'composerIcon', 'logoDark', 'composerIconDark']) {
            const required = k === 'logo' || k === 'composerIcon';
            if (ui[k] === undefined) {
                if (required) fail(`${at(k)}: required, a square image`);
                continue;
            }
            checkImage(at(k), ui[k], files, fail);
        }
    }
    for (const k of ['test_credentials', 'reviewer_instructions']) {
        if (openai.review?.[k] !== undefined) fail(`plugin.json extensions.com.openai.review.${k}: enter it in the portal; the ZIP is rejected with it`);
    }

    // mcp.json: one remote server, Streamable HTTP over https, no secrets.
    const servers = json('mcp.json').mcpServers;
    const names = Object.keys(servers || {});
    if (names.length !== 1) fail(`mcp.json: one MCP server per plugin, found ${names.length}`);
    for (const name of names) {
        const s = servers[name] || {};
        if (s.type !== 'streamable-http') fail(`mcp.json ${name}: type must be streamable-http`);
        https(`mcp.json ${name}.url`, s.url, 2048);
        if (s.headers && Object.keys(s.headers).length) fail(`mcp.json ${name}: headers are rejected`);
        if (JSON.stringify(s).includes('clientSecret')) fail(`mcp.json ${name}: must not carry a clientSecret`);
    }

    // Skills: skills/<name>/SKILL.md, each with name, description and a body.
    const skillDirs = new Set();
    for (const path of files.keys()) {
        const m = path.match(/^skills\/([^/]+)(\/.*)?$/);
        if (!m) continue;
        if (!m[2]) fail(`${path}: a file directly under skills/ is not a skill`);
        else skillDirs.add(m[1]);
    }
    if (!skillDirs.size) fail('skills/: the package needs at least one skill');
    const skillNames = new Set();
    for (const dir of [...skillDirs].sort()) {
        const path = `skills/${dir}/SKILL.md`;
        const md = text(path);
        if (md === undefined) {
            fail(`${path}: missing`);
            continue;
        }
        const front = md.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
        if (!front) {
            fail(`${path}: must start with --- front matter`);
            continue;
        }
        let meta;
        try {
            meta = parse(front[1]);
        } catch (err) {
            fail(`${path}: front matter: ${err.message}`);
            continue;
        }
        if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
            fail(`${path}: front matter must be a mapping`);
            continue;
        }
        str(`${path} name`, meta.name, 64);
        str(`${path} description`, meta.description, 1024, { multiline: true });
        if (!md.slice(front[0].length).trim()) fail(`${path}: body is empty`);
        if (typeof meta.name === 'string') {
            if (skillNames.has(meta.name)) fail(`${path}: skill name "${meta.name}" is used twice`);
            skillNames.add(meta.name);
            if (`${plugin.name}:${meta.name}`.length > 64) fail(`${path}: "${plugin.name}:${meta.name}" is longer than 64 characters`);
        }
        if (meta.metadata?.interface !== undefined) fail(`${path}: metadata.interface is ignored; put it in agents/openai.yaml`);

        const yamlPath = `skills/${dir}/agents/openai.yaml`;
        if (files.has(yamlPath)) checkAgentYaml(yamlPath, text(yamlPath), fail);
    }

    return problems;
}

function checkAgentYaml(path, source, fail) {
    let doc;
    try {
        doc = parse(source);
    } catch (err) {
        return fail(`${path}: ${err.message}`);
    }
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return fail(`${path}: must be a mapping`);
    const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const ui = doc.interface;
    if (ui === undefined) fail(`${path}: interface is required`);
    else if (!isMap(ui)) fail(`${path}: interface must be a mapping`);
    else {
        for (const k of ['display_name', 'short_description']) {
            if (typeof ui[k] !== 'string' || !ui[k].trim()) fail(`${path}: interface.${k} is required`);
        }
        if (ui.default_prompt !== undefined && (typeof ui.default_prompt !== 'string' || !ui.default_prompt.trim())) fail(`${path}: interface.default_prompt must be a non-empty string`);
        if (ui.brand_color !== undefined && !/^#[0-9A-Fa-f]{6}$/.test(ui.brand_color)) fail(`${path}: interface.brand_color must be six-digit hex`);
    }
    if (doc.policy !== undefined && !isMap(doc.policy)) fail(`${path}: policy must be a mapping`);
    else if (doc.policy !== undefined) {
        const extra = Object.keys(doc.policy).filter((k) => !['products', 'allow_implicit_invocation'].includes(k));
        if (extra.length) fail(`${path}: policy takes only products and allow_implicit_invocation, not ${extra.join(', ')}`);
        const aii = doc.policy?.allow_implicit_invocation;
        if (aii !== undefined && typeof aii !== 'boolean') fail(`${path}: policy.allow_implicit_invocation must be true or false`);
        const products = doc.policy?.products;
        if (products !== undefined && (!Array.isArray(products) || products.some((p) => !['CHAT', 'CODEX'].includes(p)))) fail(`${path}: policy.products must list CHAT and/or CODEX`);
    }
    if (doc.dependencies !== undefined && !isMap(doc.dependencies)) fail(`${path}: dependencies must be a mapping`);
    else if (doc.dependencies !== undefined) {
        const extra = Object.keys(doc.dependencies).filter((k) => k !== 'tools');
        if (extra.length) fail(`${path}: dependencies takes only tools, not ${extra.join(', ')}`);
    }
}

// A listing image: ./-prefixed path to a file in the package, PNG or SVG (the formats
// this check can measure), square, 48 to 4096 px (SVG: numeric square viewBox or
// width/height, at least 48).
function checkImage(where, value, files, fail) {
    if (typeof value !== 'string' || !value.startsWith('./')) return fail(`${where}: a path starting with ./`);
    const path = value.slice(2);
    if (path.split('/').some((s) => s === '..' || s === '')) return fail(`${where}: must stay inside the package`);
    const data = files.get(path);
    if (!data) return fail(`${where}: ${value} is not in the package`);
    if (data.length > LIMITS.imageBytes) fail(`${where}: larger than 5 MiB`);
    const ext = path.split('.').pop().toLowerCase();
    if (ext === 'svg') {
        const root = data.toString('utf8').match(/<svg\b[^>]*>/);
        if (!root) return fail(`${where}: the root element must be <svg>`);
        const attr = (n) => root[0].match(new RegExp(`\\s${n}\\s*=\\s*["']([^"']*)["']`))?.[1];
        let w, h;
        const vb = attr('viewBox')?.trim().split(/[\s,]+/);
        if (vb?.length === 4) [w, h] = [vb[2], vb[3]];
        else [w, h] = [attr('width'), attr('height')];
        if (w === undefined || h === undefined) return fail(`${where}: needs a numeric viewBox, or numeric width and height`);
        if (!/^\d+(\.\d+)?$/.test(w) || !/^\d+(\.\d+)?$/.test(h)) return fail(`${where}: SVG size must be numbers, without units`);
        if (Number(w) !== Number(h)) fail(`${where}: SVG must be square (${w}×${h})`);
        if (Number(w) < 48 || Number(h) < 48) fail(`${where}: SVG must be at least 48×48 (${w}×${h})`);
    } else if (ext === 'png') {
        const sig = data.subarray(0, 8).toString('hex');
        if (sig !== '89504e470d0a1a0a') return fail(`${where}: not a PNG file`);
        const w = data.readUInt32BE(16);
        const h = data.readUInt32BE(20);
        if (w !== h) fail(`${where}: must be square (${w}×${h})`);
        if (w < 48 || h < 48) fail(`${where}: at least 48×48 (${w}×${h})`);
        if (w > 4096 || h > 4096) fail(`${where}: at most 4096×4096 (${w}×${h})`);
    } else if (['jpg', 'jpeg', 'webp'].includes(ext)) {
        // OpenAI accepts these too, but this check cannot read their size, so it would
        // pass an image the portal rejects. Use PNG or SVG, or add a decoder here first.
        fail(`${where}: use a PNG or SVG; this check cannot verify JPEG or WebP dimensions`);
    } else {
        fail(`${where}: must be .png or .svg (OpenAI also takes .jpg, .jpeg and .webp)`);
    }
}

export function buildZip(files) {
    const entries = {};
    for (const path of [...files.keys()].sort()) entries[path] = [new Uint8Array(files.get(path)), { mtime: MTIME }];
    return zipSync(entries, { level: 9 });
}

// Reads the built ZIP back: it must hold exactly the package's files, unchanged, with
// plugin.json at the root and nothing excluded.
export function checkZip(zip, files) {
    const problems = [];
    if (zip.length > LIMITS.zipBytes) problems.push(`ZIP: ${zip.length} bytes, at most 100 MB`);
    const out = unzipSync(zip);
    const names = Object.keys(out).sort();
    const want = [...files.keys()].sort();
    if (names.join('\n') !== want.join('\n')) problems.push(`ZIP: holds ${names.length} entries, expected ${want.length}`);
    for (const name of names) {
        if (!files.get(name)?.equals(Buffer.from(out[name]))) problems.push(`ZIP: ${name} differs from the source file`);
    }
    if (!out['plugin.json']) problems.push('ZIP: plugin.json must be at the root');
    return problems;
}

// CLI: build, read back, check, write.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    const out = process.argv[2] || 'aurascape-openai-plugin.zip';
    const { files, problems } = collectPackage();
    problems.push(...checkPackage(files));
    const zip = buildZip(files);
    problems.push(...checkZip(zip, files));
    if (problems.length) {
        for (const p of problems) console.error(`✗ ${p}`);
        process.exit(1);
    }
    writeFileSync(out, zip);
    for (const path of files.keys()) console.log(`  ${path}`);
    console.log(`✓ ${out}: ${files.size} files, ${zip.length} bytes`);
}
