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


backend/src/


config/

controllers/

services/

repositories/

models/

routes/

middleware/

utils/



---

# Frontend Architecture


Technology:


React

Vite

TypeScript (Optional)


Structure:


frontend/src/


components/

pages/

layouts/

router/

services/

hooks/

utils/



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


Database:

MySQL



Flow:


Model

↓

Migration

↓

Database

