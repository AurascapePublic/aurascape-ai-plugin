// Checks that the per-vendor files agree with each other and with the skills:
// - every manifest parses, and the Claude and OpenAI plugins share a name and version;
// - both MCP configs name only the same server, URL and streamable HTTP transport;
// - every skill has a lowercase-hyphen name matching its folder, and an
//   agents/openai.yaml whose MCP dependency matches mcp.json and .mcp.json, and whose
//   default prompt names the skill as $skill-name;
// - the OpenAI upload (openai-package.mjs) holds only the portable plugin, passes
//   OpenAI's submission checks, and zips and reads back unchanged.
// Exits non-zero with every problem found.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
import { collectPackage, checkPackage, buildZip, checkZip } from './openai-package.mjs';

const problems = [];
const fail = (msg) => problems.push(msg);
const json = (path) => {
    try {
        return JSON.parse(readFileSync(path, 'utf8'));
    } catch (err) {
        fail(`${path}: ${err.message}`);
        return {};
    }
};

// Every manifest parses, and both plugins carry the same name and version.
const openaiPlugin = json('plugin.json');
const claudePlugin = json('.claude-plugin/plugin.json');
json('.claude-plugin/marketplace.json');
for (const key of ['name', 'version']) {
    if (!openaiPlugin[key] || openaiPlugin[key] !== claudePlugin[key]) {
        fail(`plugin.json and .claude-plugin/plugin.json: ${key} must be set and match`);
    }
}

// The one MCP server, as each vendor's config names it.
const portable = json('mcp.json').mcpServers || {};
const claude = json('.mcp.json').mcpServers || {};
const servers = Object.keys(portable);
if (servers.length !== 1) fail(`mcp.json: expected one MCP server, found ${servers.length}`);
if (Object.keys(claude).join() !== servers.join()) fail(`.mcp.json: must name exactly the mcp.json server (${servers.join()})`);
const [serverName] = servers;
const server = portable[serverName];
if (server?.type !== 'streamable-http') fail(`mcp.json: ${serverName} type must be streamable-http`);
if (claude[serverName]?.type !== 'http') fail(`.mcp.json: ${serverName} type must be http (streamable HTTP)`);
if (claude[serverName]?.url !== server?.url) fail(`.mcp.json: ${serverName} url must match mcp.json (${server?.url})`);

const skills = readdirSync('skills', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
for (const name of skills) {
    const dir = `skills/${name}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) fail(`${dir}: folder name must be lowercase-hyphen`);

    const skillMd = readFileSync(`${dir}/SKILL.md`, 'utf8');
    const front = skillMd.match(/^---\n([\s\S]*?)\n---\n/);
    const meta = front ? parse(front[1]) : null;
    if (meta?.name !== name) fail(`${dir}/SKILL.md: name must be "${name}"`);
    if (!meta?.description) fail(`${dir}/SKILL.md: description is required`);

    const yamlPath = `${dir}/agents/openai.yaml`;
    if (!existsSync(yamlPath)) {
        fail(`${yamlPath}: missing; ChatGPT and Codex give the skill no Aurascape tools without it`);
        continue;
    }
    const openai = parse(readFileSync(yamlPath, 'utf8'));
    const mcp = (openai?.dependencies?.tools || []).filter((t) => t?.type === 'mcp');
    if (mcp.length !== 1) {
        fail(`${yamlPath}: expected one mcp dependency, found ${mcp.length}`);
        continue;
    }
    const [dep] = mcp;
    if (dep.value !== serverName) fail(`${yamlPath}: mcp value must be "${serverName}"`);
    if (dep.url !== server?.url) fail(`${yamlPath}: mcp url must match mcp.json (${server?.url})`);
    if (dep.transport !== 'streamable_http') fail(`${yamlPath}: mcp transport must be streamable_http`);
    if (!openai?.interface?.display_name) fail(`${yamlPath}: interface.display_name is required`);
    // A starter prompt invokes the skill only when it names it.
    const prompt = openai?.interface?.default_prompt;
    if (typeof prompt !== 'string' || !prompt.includes(`$${name}`)) fail(`${yamlPath}: default_prompt is required and must mention $${name}`);
}

// The OpenAI upload, built in memory the way CI builds the artifact.
const pkg = collectPackage();
problems.push(...pkg.problems, ...checkPackage(pkg.files), ...checkZip(buildZip(pkg.files), pkg.files));

if (problems.length) {
    for (const p of problems) console.error(`✗ ${p}`);
    process.exit(1);
}
console.log(`✓ ${skills.length} skills, OpenAI upload of ${pkg.files.size} files`);
