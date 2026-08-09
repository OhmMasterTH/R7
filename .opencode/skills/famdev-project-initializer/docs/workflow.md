# FamDev Initialization Workflow


# Phase 1: Requirement Interview


AI must collect:


Project Name

Project Description

Project Type

Database Name

Package Manager

Optional Features



---

# Phase 2: Requirement Analysis


AI analyzes:


Business Goal

Required Modules

User Roles

Database Requirement

Application Flow



---

# Phase 3: Architecture Design


AI generates:


System Architecture

Frontend Architecture

Backend Architecture

Database Architecture



---

# Phase 4: Database Design


AI creates:


Entities

Relationships

Migration Plan

Seeder Plan



Default:


users table


---

# Phase 5: Project Structure


AI creates folder structure:


```
project-name/
├── src/
│   ├── client/
│   ├── server/
│   └── shared/
├── database/
│   ├── config/
│   ├── migrations/
│   ├── seeders/
│   └── models/
├── public/
├── views/
├── .env.example
├── package.json
├── vite.config.js
└── README.md
```



---

# Phase 6: Approval


AI presents:


Project Summary


Example:


Project:

Restaurant Management


Architecture:

SSR


Backend:

Express


Frontend:

React Vite


Database:

MySQL Sequelize


Features:

JWT Authentication


Ask:


Generate project?



---

# Phase 7: Generation


After approval:


Generate:


Backend

Frontend

Database

Authentication

Dashboard

Documentation


---

# Phase 8: Database Setup


After code generation, AI must run:


1. Install dependencies (npm install)

2. Create database (npx sequelize-cli db:create)

3. Run migrations (npx sequelize-cli db:migrate)

4. Run seeders (npx sequelize-cli db:seed:all)


If any command fails, report error to user and stop.


---

# Phase 9: Validation


AI verifies:


Application builds

Database migration works

Authentication works

Routes work

README exists
