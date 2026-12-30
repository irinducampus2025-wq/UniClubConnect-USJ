# UniTalent USJ (`unitalent-club-project-matching`) — Backend API

## Setup

1. Install dependencies:
   npm install

2. Create a MySQL database:
   CREATE DATABASE unitalent_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

3. Import the schema:
   mysql -u root -p unitalent_db < database/schema.sql

4. Copy `.env` and fill in your MySQL credentials and JWT secret.

5. Seed initial data (optional):
   npm run seed

6. Start the server:
   npm run dev   # development (with nodemon auto-reload)
   npm start     # production
