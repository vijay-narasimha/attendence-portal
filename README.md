# Attendance Portal — Admin/HR & Employee

A full-stack attendance management application featuring role-based Admin/HR and Employee portals.

## Technology Stack

- **Frontend:** React + Vite
- **Backend:** Node.js + Express.js REST API
- **Database:** PostgreSQL
- **Authentication:** JWT (JSON Web Tokens)
- **Password Security:** bcrypt password hashing

## Features

- Role-based Admin/HR and Employee portals
- Employee management
- Attendance tracking
- Leave request management
- Attendance correction requests
- Payroll and payslip management
- Audit logs
- Secure login and authentication

## Project Setup

### Prerequisites

1. Node.js 18 or later
2. PostgreSQL 14 or later
3. npm

### 1. Database Setup

Create a PostgreSQL database named:

`attendance_portal_v2`

Configure your database connection in `server/.env` using the provided `.env.example` as a reference.

### 2. Backend Setup

Open a terminal and run:

```bash
cd server
npm install
npm run db:init
npm run seed
npm run dev
```

The backend API runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal and run:

```bash
cd client
npm install
npm run dev
```

### 4. Open the Application

Visit the Vite development URL:

`http://localhost:5173`

## Security Notes

- Change demo credentials before deployment.
- Keep database credentials and JWT secrets private.
- Do not commit `.env` files to GitHub.
- Review security, privacy, and payroll requirements before production deployment.

## Project Status

The application has been tested, and test records have been cleared from the submission database. The HR administrator account has been preserved.

---

**Attendance Portal**  
Role-Based Workforce & Attendance Management System

