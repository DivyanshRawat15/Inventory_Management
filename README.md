# Inventory Demand System

Full-stack inventory management system with authentication, product and sales management, inventory monitoring, low stock alerts, and simple demand prediction.

## Structure

- `frontend/`: React + Vite + Tailwind admin dashboard
- `backend/`: Node.js + Express + MySQL API with MVC structure

## Quick Start

1. Copy env files:
   - `cp backend/.env.example backend/.env`
   - `cp frontend/.env.example frontend/.env`
2. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`
3. Create the MySQL schema and run:
   - `backend/src/migrations/001_create_tables.sql`
4. Start the backend:
   - `npm run dev`
5. Start the frontend:
   - `npm run dev`

## API Highlights

- `POST /api/register`
- `POST /api/login`
- `POST /api/forgot-password`
- `POST /api/reset-password`
- `GET|POST /api/products`
- `PUT|DELETE /api/products/:id`
- `GET|POST /api/sales`
- `GET|PUT /api/inventory`
- `GET|PUT|DELETE /api/users/:id`
