#!/usr/bin/env node
// Generate harness-specific agent files from the canonical agents/*.md bodies.
// Run with `npm run build:agents` after editing agents/*.md.
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const AGENTS = [
  {
    file: 'librarian',
    effort: 'low',
    sandbox: 'read-only',
    tools: ['Bash', 'Read'],
    nicknames: ['Lyra', 'Quill', 'Margery'],
  },
  {
    file: 'item-reader',
    effort: 'medium',
    sandbox: 'workspace-write',
    tools: ['Bash', 'Read'],
    nicknames: ['Ash', 'Reed', 'Mira'],
  },
  {
    file: 'book-writer',
    effort: 'medium',
    sandbox: 'workspace-write',
    tools: ['Bash', 'Read', 'Write'],
    nicknames: ['Ink', 'Page', 'Scribe'],
  },
  {
    file: 'book-enricher',
    effort: 'low',
    sandbox: 'read-only',
    tools: ['Bash', 'Read'],
    nicknames: ['Index', 'Label', 'Meta'],
  },
]

function parseAgent(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw)
  if (!match) throw new Error('agent file has no frontmatter')
  const frontmatter = match[1] ?? ''
  const description = frontmatter
    .split('\n')
    .find(line => /^description:\s*/.test(line))
    ?.replace(/^description:\s*/, '')
    .trim()
  if (!description) throw new Error('agent file has no description')
  return { description, body: (match[2] ?? '').trim() }
}

async function main() {
  const codexDir = path.join(root, 'codex', 'agents')
  const copilotDir = path.join(root, 'github-copilot', 'agents')
  await fs.mkdir(codexDir, { recursive: true })
  await fs.mkdir(copilotDir, { recursive: true })

  for (const agent of AGENTS) {
    const raw = await fs.readFile(path.join(root, 'agents', `${agent.file}.md`), 'utf8')
    const { description, body } = parseAgent(raw)
    if (body.includes("'''")) throw new Error(`${agent.file}: body contains a TOML literal terminator`)

    const name = `smartbooks-${agent.file}`
    const toml = [
      `name = "${name}"`,
      `description = ${JSON.stringify(description)}`,
      `model_reasoning_effort = "${agent.effort}"`,
      `sandbox_mode = "${agent.sandbox}"`,
      `developer_instructions = '''`,
      body,
      `'''`,
      `nickname_candidates = ${JSON.stringify(agent.nicknames)}`,
      '',
    ].join('\n')
    await fs.writeFile(path.join(codexDir, `${name}.toml`), toml, 'utf8')

    const copilot = [
      '---',
      `name: ${name}`,
      `description: ${JSON.stringify(description)}`,
      `tools: [${agent.tools.join(', ')}]`,
      'include-custom-instructions: false',
      '---',
      body,
      '',
    ].join('\n')
    await fs.writeFile(path.join(copilotDir, `${name}.agent.md`), copilot, 'utf8')
  }

  // Harness skill files are copies of the canonical skill so every host installs
  // the same workflow. Regenerate them whenever skills/smartbooks/SKILL.md changes.
  const skill = await fs.readFile(path.join(root, 'skills', 'smartbooks', 'SKILL.md'), 'utf8')
  await fs.writeFile(path.join(root, 'SKILL.md'), skill, 'utf8')
  await fs.writeFile(path.join(root, 'codex', 'SKILL.md'), skill, 'utf8')
  await fs.writeFile(path.join(root, 'github-copilot', 'SKILL.md'), skill, 'utf8')

  console.log(
    `Generated ${AGENTS.length} Codex TOML, ${AGENTS.length} Copilot agent files and 3 skill copies.`,
  )
}

main().catch(err => {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
})
