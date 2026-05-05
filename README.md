# Project Management System

## Stack
- Backend: Node.js + TypeScript + Express + MongoDB (Mongoose)
- Frontend: React + TypeScript + Vite

## Setup

### 1. MongoDB Atlas
1. Go to [cloud.mongodb.com](https://cloud.mongodb.com) and create a free cluster
2. Under **Database Access** → create a user with read/write permissions
3. Under **Network Access** → add your IP (or `0.0.0.0/0` for dev)
4. Click **Connect** → **Drivers** → copy the connection string
5. Replace `<username>`, `<password>`, and `<dbname>` in your `.env`

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env   # paste your Atlas URI + set JWT_SECRET

# seed the database (creates collections, indexes, admin user, sample data)
npm run seed

# start dev server
npm run dev
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

## API Reference

| Method | Endpoint | Auth | Role |
|--------|----------|------|------|
| POST | /api/auth/signup | No | — |
| POST | /api/auth/login | No | — |
| GET | /api/users/me | Yes | any |
| PATCH | /api/users/me | Yes | any |
| GET | /api/users | Yes | admin |
| PATCH | /api/users/:id/approve | Yes | admin |
| DELETE | /api/users/:id | Yes | admin |
| GET | /api/projects | Yes | any |
| POST | /api/projects | Yes | admin |
| GET | /api/projects/:id | Yes | any |
| POST | /api/projects/:id/members | Yes | admin |
| DELETE | /api/projects/:id | Yes | admin |
| GET | /api/tasks | Yes | any |
| POST | /api/tasks | Yes | admin/member |
| GET | /api/tasks/:id | Yes | any |
| PATCH | /api/tasks/:id/status | Yes | assigned/admin |
| PATCH | /api/tasks/:id/assign | Yes | admin |
| DELETE | /api/tasks/:id | Yes | admin |

## User Flow
1. User signs up → status: `pending`
2. Admin approves → status: `active`
3. Active users can log in and get a JWT
4. Task status transitions: `todo` → `in-progress` → `done`
