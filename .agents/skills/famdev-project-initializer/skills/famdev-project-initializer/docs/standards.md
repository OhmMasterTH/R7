# Development Standards


# Naming Convention


Javascript:

camelCase


React Component:

PascalCase


Database:

snake_case



---

# API Standard


Success Response:


{
 success:true,
 message:"",
 data:{}
}



Error Response:


{
 success:false,
 message:"",
 errors:[]
}



---

# Database Standard


Table:


users


Columns:


created_at

updated_at

deleted_at



Use Sequelize paranoid mode.



---

# Security Standard


Required:


helmet

cors

bcrypt

JWT

rate-limit



---

# Environment Standard


Required:


.env

.env.example



Variables:


APP_NAME

PORT

DB_HOST

DB_PORT

DB_USER

DB_PASSWORD

DB_DATABASE

JWT_SECRET

JWT_EXPIRE



---

# Documentation Standard


Every project must include:


README

Installation

Environment

Database Setup

Migration

Seeder

Build

Deployment


---


# Code Quality Standard


## ESLint

Required:

- .eslintrc.json or eslint.config.js

- npm run lint

- npm run lint:fix


## Prettier

Required:

- .prettierrc

- npm run format

- npm run format:check


## Git Hooks (Optional)

Required:

- .husky/pre-commit

- Run lint before commit
