# FamDev Project Initializer

AI Agent Skill for generating production-ready Fullstack SSR Applications.

---

## 📌 Features

- **Frontend:** React + Vite 8 + Tailwind CSS + shadcn/ui
- **Backend:** Node.js + Express.js (SSR Architecture)
- **Language:** JavaScript or TypeScript
- **Database:** MySQL + Sequelize ORM + Sequelize CLI (Migrations & Seeders)
- **Authentication:** JWT Token + bcrypt password hashing
- **Included Modules:** User Management, Admin Dashboard, Login/Logout, Error Handling (404/Unauthorized)

---

## 📤 How to Push to Git (GitHub / GitLab)

If you haven't pushed this repository to Git yet, follow these steps:

```bash
# 1. Initialize git (if not already done)
git init

# 2. Add all files to staging
git add .

# 3. Create initial commit
git commit -m "feat: initial commit for famdev-project-initializer skill"

# 4. Set default branch to main
git branch -M main

# 5. Add remote origin (replace with your repo URL)
git remote add origin https://github.com/<your-username>/famdev-project-initializer.git

# 6. Push to GitHub
git push -u origin main
```

---

## 📦 How to Install & Use Skill

### Option 1: Standard Agent Skills CLI (`npx skills add`)

Using the Agent Skills CLI (supported by Claude Code, Cursor, Antigravity, and AI Agents):

```bash
# Add entire repository
npx skills add <your-username>/famdev-project-initializer

# Add specific skill from repository URL
npx skills add https://github.com/<your-username>/famdev-project-initializer --skill famdev-project-initializer
```

### Option 2: Run directly using npx
```bash
# Install skill locally into workspace
npx git+https://github.com/<your-username>/famdev-project-initializer.git add
```

### Option 3: Install globally via npm
```bash
# Global installation from Git repo
npm install -g git+https://github.com/<your-username>/famdev-project-initializer.git

# Run the CLI tool
famdev-init add
```

---

## 🤖 Usage with AI Agents (Antigravity, Claude, Cursor)

1. **In Antigravity / AI Agent:**
   Import or copy `SKILL.md` into your custom skills directory (`.gemini/skills/famdev-project-initializer/SKILL.md` or global skills directory).

2. **In Chat Prompt:**
   Ask your AI Agent:
   > "Initialize a new project using FamDev Project Initializer skill"

---

## 📁 Repository Structure

```
.
├── SKILL.md           # Main AI Skill specification & workflow
├── README.md          # Documentation & usage guide
├── package.json       # npm package configuration
├── .gitignore         # Git ignore configuration
├── bin/
│   └── cli.js         # CLI installer script
├── docs/              # System architecture & standards documentation
│   ├── architecture.md
│   ├── standards.md
│   └── workflow.md
└── examples/          # Example system architecture plans
    └── restaurant-system.md
```

---

## 📄 License

MIT License
