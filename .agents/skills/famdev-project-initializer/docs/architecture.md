# Application Architecture


# Overview


The application uses Server Side Rendering architecture.



Browser

↓

Express Server

↓

React SSR Renderer

↓

HTML Response



---

# Backend Architecture


Technology:


Node.js

Express.js

TypeScript (Optional)


Structure:


src/server/


middleware/

routes/


Pattern:

Controller → Service → Repository → Model



---

# Frontend Architecture


Technology:


React

Vite

TypeScript (Optional)


Structure:


src/client/


App.jsx / App.tsx

main.jsx / main.tsx

pages/


src/shared/


components/

hooks/

utils/

services/



---

# SSR Flow


User Request


↓

Express Route


↓

Load Required Data


↓

Render React Component


↓

Return HTML



---

# Authentication Flow



User

↓

Login Page

↓

POST /api/auth/login

↓

Validate Password

↓

Generate JWT

↓

Return Token

↓

Access Protected Dashboard



---

# Database Architecture


ORM:

Sequelize


Supported Databases:

MySQL (Default)

PostgreSQL (Alternative)

SQLite (Development)


Flow:


Model

↓

Migration

↓

Database


## Database Selection Guide

| Database | Use Case | Pros | Cons |
|----------|----------|------|------|
| MySQL | Production (Default) | Reliable, widely supported | Requires setup |
| PostgreSQL | Production (Advanced) | Advanced features, better performance | More complex setup |
| SQLite | Development/Testing | Zero config, file-based | Limited concurrency |


---

# Docker Architecture (If Enabled)


## Development Stack

┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Browser   │────▶│  App:3000   │────▶│  DB:3306    │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │ Adminer:8080│
                    └─────────────┘


Services:
- app: Node.js with hot reload
- db: MySQL/PostgreSQL
- adminer: Database management UI


## Production Architecture

┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Browser   │────▶│   Nginx     │────▶│  App:3000   │
└─────────────┘     └─────────────┘     └─────────────┘
                                                 │
                                                 ▼
                                          ┌─────────────┐
                                          │  DB:3306    │
                                          └─────────────┘


Multi-stage Dockerfile:
- Build stage: Compile frontend assets
- Production stage: Minimal Node.js runtime
- Non-root user for security
- Health checks included


---

# SSR Setup Example (Vite + React + Express)


## Project Structure

```
project/
├── src/
│   ├── client/          # Client-side React
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── pages/
│   ├── server/          # Express server
│   │   ├── index.js
│   │   └── middleware/
│   └── shared/          # Shared components
│       └── components/
├── vite.config.js       # Vite config
├── server.js            # Production server
└── package.json
```


## vite.config.js (SSR Config)

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        client: './src/client/main.jsx',
        server: './src/server/index.js'
      }
    }
  },
  ssr: {
    noExternal: ['some-package']
  }
})
```


## server.js (Production Server)

```javascript
import express from 'express'
import { createServer as createViteServer } from 'vite'

async function createServer() {
  const app = express()
  
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'custom'
  })
  
  app.use(vite.middlewares)
  
  app.use('*', async (req, res) => {
    const url = req.originalUrl
    
    // Load the SSR entry point
    const { render } = await vite.ssrLoadModule('/src/server/index.js')
    
    const html = await render(url)
    
    res.status(200).set({ 'Content-Type': 'text/html' }).end(html)
  })
  
  app.listen(3000)
}

createServer()
```


## src/server/index.js (SSR Renderer)

```javascript
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import App from '../client/App'

export function render(url) {
  const appHtml = renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>
  )
  
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>My App</title>
      </head>
      <body>
        <div id="root">${appHtml}</div>
        <script type="module" src="/src/client/main.jsx"></script>
      </body>
    </html>
  `
}
```


## Build Commands

```bash
# Development
npm run dev          # Run Vite dev server + Express

# Production Build
npm run build        # Build for production
npm start            # Start production server

# Build Output
# dist/
# ├── client/      # Static assets (JS, CSS)
# ├── server/      # SSR server code
# └── package.json # Production dependencies
```


## package.json Scripts

```json
{
  "scripts": {
    "dev": "node server.js",
    "build": "vite build",
    "start": "NODE_ENV=production node dist/server/index.js"
  }
}
```


## Deployment (Build แล้ววาง)

### Option 1: VPS / Dedicated Server

```bash
# 1. Build
npm run build

# 2. Upload dist/ folder to server
scp -r dist/ user@server:/var/www/app/

# 3. On server
cd /var/www/app
npm install --production
npm start
```

### Option 2: Shared Hosting (cPanel)

```bash
# 1. Build locally
make build

# 2. Zip the dist folder
cd dist
zip -r app.zip .

# 3. Upload via cPanel File Manager

# 4. Extract and setup Node.js app
```

### Option 3: PM2 (Process Manager)

```bash
# On server
pm2 start dist/server/index.js --name myapp
pm2 save
pm2 startup
```

