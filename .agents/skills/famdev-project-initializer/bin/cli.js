#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const skillPath = path.join(rootDir, 'SKILL.md');

const args = process.argv.slice(2);

if (args.includes('--print') || args.includes('-p')) {
  if (fs.existsSync(skillPath)) {
    console.log(fs.readFileSync(skillPath, 'utf8'));
  } else {
    console.error('SKILL.md not found.');
    process.exit(1);
  }
  process.exit(0);
}

if (args.includes('--install') || args.includes('-i') || args.includes('add') || args.includes('install')) {
  const targetDir = path.join(process.cwd(), '.gemini', 'skills', 'famdev-project-initializer');
  try {
    fs.mkdirSync(targetDir, { recursive: true });
    fs.copyFileSync(skillPath, path.join(targetDir, 'SKILL.md'));
    
    // Copy docs and examples if present
    const docsSrc = path.join(rootDir, 'docs');
    const docsDest = path.join(targetDir, 'docs');
    if (fs.existsSync(docsSrc)) {
      fs.cpSync(docsSrc, docsDest, { recursive: true });
    }

    const examplesSrc = path.join(rootDir, 'examples');
    const examplesDest = path.join(targetDir, 'examples');
    if (fs.existsSync(examplesSrc)) {
      fs.cpSync(examplesSrc, examplesDest, { recursive: true });
    }

    console.log(`\x1b[32m✔ Successfully installed skill to: ${targetDir}\x1b[0m`);
  } catch (err) {
    console.error('\x1b[31m✖ Failed to install skill:\x1b[0m', err.message);
    process.exit(1);
  }
  process.exit(0);
}

console.log(`
\x1b[36m========================================================\x1b[0m
\x1b[1m🚀 FamDev Project Initializer (AI Agent Skill)\x1b[0m
\x1b[36m========================================================\x1b[0m

AI Skill for generating production-ready Fullstack SSR Applications:
- React + Vite 8
- Node.js + Express SSR
- MySQL + Sequelize ORM
- JWT Authentication

\x1b[1mUsage with npm / npx:\x1b[0m
  npx famdev-project-initializer --install  Install skill to local .gemini/skills directory
  npx famdev-project-initializer --print    Print SKILL.md rules to console

\x1b[1mUsage with AI Agents (Antigravity / Claude / Cursor):\x1b[0m
  1. Add this repository link or SKILL.md content to your agent configuration.
  2. Ask your AI agent to run: "Initialize project using FamDev Project Initializer"

`);
