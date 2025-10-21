# Enterprise System with Notifications

A modern enterprise management system with a React frontend and Node.js backend for notifications.

## 🏗️ Project Architecture

This project consists of **TWO separate applications**:

### 1. 🎨 Frontend (React + TypeScript)

- **Port:** `3000` (Vite dev server)
- **Location:** Root directory (`/src`, `/public`, etc.)
- **Technology:** React 18, TypeScript, Tailwind CSS, Vite
- **Purpose:** User interface for the enterprise system

### 2. 🚀 Backend (Node.js + Express)

- **Port:** `5000` (API server)
- **Location:** `/backend` directory
- **Technology:** Node.js, Express, Joi validation
- **Purpose:** REST API for notifications and user management

## 🚀 Quick Start

### Start Backend Server (Required for notifications)

```bash
# Terminal 1 - Start backend API
cd backend
npm install
npm start
# ✅ Backend running on http://localhost:5000
```

### Start Frontend Application

```bash
# Terminal 2 - Start frontend
npm install
npm run dev
# ✅ Frontend running on http://localhost:3000
```

### Access the Application

- **Frontend UI:** http://localhost:300o
- **Backend API:** http://localhost:5000
- **API Health:** http://localhost:5000/health

## 🔐 Admin Login Credentials

To access the admin dashboard, use the following credentials:

- **Email:** `admin@example.com`
- **Password:** `admin123`

**Note:** This is a demo application. In production, implement proper authentication and authorization.

## 📋 Features

- ✅ **Admin Dashboard** - Overview and system statistics
- ✅ **User Management** - CRUD operations for users
- ✅ **Notifications System** - Real-time messaging between users
  - Send individual notifications
  - Send bulk notifications
  - Mark as read/unread
  - Priority levels (low, normal, high)
  - User management
- ✅ **Settings** - System configuration
- ✅ **Admin Authentication** - Secure login system for administrators

## 🔧 Development

### Frontend Commands

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Run ESLint
```

### Backend Commands

```bash
cd backend
npm start          # Start production server
npm run dev        # Start with nodemon (auto-restart)
```

## 🧪 API Testing

For comprehensive API testing with Postman, see: [`API-TESTING-README.md`](./API-TESTING-README.md)

### Quick API Test

```bash
# Test backend health
curl http://localhost:5000/health

# Get users
curl http://localhost:5000/api/users

# Send notification
curl -X POST http://localhost:5000/api/notifications \
  -H "Content-Type: application/json" \
  -d '{"from":"user1@company.com","to":"user2@company.com","message":"Hello!","priority":"normal"}'
```

## 📁 Project Structure

```
.
├── src/                    # Frontend source code
│   ├── components/         # Reusable React components
│   ├── pages/             # Page components
│   └── ...
├── backend/               # Backend API server
│   ├── server.js          # Express server with all endpoints
│   ├── package.json       # Backend dependencies
│   └── node_modules/      # Backend dependencies
├── package.json           # Frontend dependencies
├── vite.config.ts         # Vite configuration
├── tailwind.config.js     # Tailwind CSS configuration
└── API-TESTING-README.md  # Comprehensive API testing guide
```

## 🚨 Important Notes

1. **Both servers must be running** for the notifications feature to work
2. **Frontend:** Runs on port `3000` (Vite)
3. **Backend:** Runs on port `5000` (Express)
4. **No database required** - Uses in-memory storage for demo purposes
5. **CORS enabled** - Frontend can communicate with backend

## 🐛 Troubleshooting

### Backend not starting

```bash
# Check if port 5000 is in use
netstat -ano | findstr :5000

# Kill process if needed
taskkill /PID <PID> /F
```

### Frontend not connecting to backend

1. Ensure backend is running on port 5000
2. Check browser console for CORS errors
3. Verify API_BASE in `src/pages/Notifications.tsx` points to `http://localhost:5000/api`

### Port conflicts

- Frontend uses port 3000 (Vite default)
- Backend uses port 5000 (configured in server.js)
- Change ports in respective config files if needed

---

**Need help?** Check the [`API-TESTING-README.md`](./API-TESTING-README.md) for detailed testing instructions! 🎉
