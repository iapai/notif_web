const express = require("express");
const cors = require("cors");
const Joi = require("joi");
const dotenv = require("dotenv");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = express();
const PORT = process.env.PORT || 3001;

// Load environment
dotenv.config();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// In-memory storage (in real app, use database)
let users = [
  { id: 1, email: "admin@company.com", name: "Admin User", active: true },
  { id: 2, email: "user1@company.com", name: "John Doe", active: true },
  { id: 3, email: "user2@company.com", name: "Jane Smith", active: true },
  { id: 4, email: "user3@company.com", name: "Bob Johnson", active: true },
];

let notifications = [
  {
    id: 1,
    from: "admin@company.com",
    to: "user1@company.com",
    message: "Welcome to the system! Please complete your profile setup.",
    timestamp: new Date().toISOString(),
    read: false,
    priority: "normal",
  },
  {
    id: 2,
    from: "user2@company.com",
    to: "user1@company.com",
    message: "Your order #12345 has been processed and will be shipped soon.",
    timestamp: new Date(Date.now() - 60000).toISOString(),
    read: true,
    priority: "high",
  },
  {
    id: 3,
    from: "admin@company.com",
    to: "user2@company.com",
    message: "System maintenance scheduled for tonight at 2 AM UTC.",
    timestamp: new Date(Date.now() - 120000).toISOString(),
    read: false,
    priority: "low",
  },
];

let nextNotificationId = 4;
let nextUserId = 5;

// =============================
// SQLite Database Initialization
// =============================
const DB_FILE = process.env.DB_FILE || "./data.sqlite";
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

const db = new sqlite3.Database(DB_FILE);

db.serialize(() => {
  db.run(
    `CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL
    )`
  );

  // Seed a default admin if table is empty (for first-time setup)
  db.get(`SELECT COUNT(1) as cnt FROM admins`, [], async (err, row) => {
    if (err) {
      console.error("DB count error:", err);
      return;
    }
    if (row && row.cnt === 0) {
      try {
        const passwordHash = await bcrypt.hash("admin123", 10);
        const now = new Date().toISOString();
        db.run(
          `INSERT INTO admins (email, name, password_hash, role, created_at) VALUES (?, ?, ?, 'admin', ?)`,
          ["admin@example.com", "Default Admin", passwordHash, now],
          function (insertErr) {
            if (insertErr) {
              console.error("DB seed insert error:", insertErr);
            } else {
              console.log("Seeded default admin: admin@example.com / admin123");
            }
          }
        );
      } catch (seedErr) {
        console.error("Seed error:", seedErr);
      }
    }
  });
});

// Validation schemas
const notificationSchema = Joi.object({
  from: Joi.string().email().required(),
  to: Joi.string().email().required(),
  message: Joi.string().min(1).max(500).required(),
  priority: Joi.string().valid("low", "normal", "high").default("normal"),
});

const userSchema = Joi.object({
  email: Joi.string().email().required(),
  name: Joi.string().min(2).max(100).required(),
  active: Joi.boolean().default(true),
});

// Helper functions
const findUserByEmail = (email) => users.find((u) => u.email === email);
const validateUserExists = (email) => {
  const user = findUserByEmail(email);
  if (!user) {
    throw new Error(`User with email ${email} not found`);
  }
  if (!user.active) {
    throw new Error(`User with email ${email} is inactive`);
  }
  return user;
};

// Error handler middleware
const errorHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Routes

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    users: users.length,
    notifications: notifications.length,
    db_file: DB_FILE,
  });
});

// =============================
// Admin Auth (SQLite-backed)
// =============================
const adminRegisterSchema = Joi.object({
  email: Joi.string().email().required(),
  name: Joi.string().min(2).max(100).required(),
  password: Joi.string().min(6).max(128).required(),
});

const adminLoginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

app.post(
  "/api/admin/register",
  errorHandler(async (req, res) => {
    const { error, value } = adminRegisterSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details.map((d) => d.message),
      });
    }

    const { email, name, password } = value;
    const passwordHash = await bcrypt.hash(password, 10);
    const createdAt = new Date().toISOString();

    db.run(
      `INSERT INTO admins (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)`
      , [email, name, passwordHash, createdAt]
      , function (err) {
        if (err) {
          if (String(err.message).includes("UNIQUE")) {
            return res.status(409).json({ error: "Admin already exists" });
          }
          console.error("DB insert error:", err);
          return res.status(500).json({ error: "Failed to create admin" });
        }
        const admin = { id: this.lastID, email, name, role: "admin", created_at: createdAt };
        return res.status(201).json({ admin });
      }
    );
  })
);

app.post(
  "/api/admin/login",
  errorHandler(async (req, res) => {
    const { error, value } = adminLoginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details.map((d) => d.message),
      });
    }

    const { email, password } = value;
    db.get(`SELECT * FROM admins WHERE email = ?`, [email], async (err, row) => {
      if (err) {
        console.error("DB select error:", err);
        return res.status(500).json({ error: "Database error" });
      }
      if (!row) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const passwordOk = await bcrypt.compare(password, row.password_hash);
      if (!passwordOk) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = jwt.sign(
        { adminId: row.id, email: row.email, role: row.role },
        JWT_SECRET,
        { expiresIn: "7d" }
      );

      return res.json({
        token,
        admin: { id: row.id, email: row.email, name: row.name, role: row.role },
      });
    });
  })
);

// User management endpoints
app.get("/api/users", (req, res) => {
  res.json(users.filter((u) => u.active));
});

app.get(
  "/api/users/:email",
  errorHandler(async (req, res) => {
    const { email } = req.params;
    const user = findUserByEmail(email);

    if (!user) {
      return res.status(404).json({
        error: "User not found",
        message: `No user found with email: ${email}`,
      });
    }

    res.json(user);
  })
);

app.post(
  "/api/users",
  errorHandler(async (req, res) => {
    const { error, value } = userSchema.validate(req.body);

    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details.map((d) => d.message),
      });
    }

    // Check if user already exists
    if (findUserByEmail(value.email)) {
      return res.status(409).json({
        error: "User already exists",
        message: `User with email ${value.email} already exists`,
      });
    }

    const newUser = {
      id: nextUserId++,
      ...value,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    res.status(201).json(newUser);
  })
);

// Notification endpoints

// Get all notifications for a user
app.get(
  "/api/notifications/:userEmail",
  errorHandler(async (req, res) => {
    const { userEmail } = req.params;
    const { unread_only, limit, priority } = req.query;

    // Validate user exists
    validateUserExists(userEmail);

    let userNotifications = notifications.filter((n) => n.to === userEmail);

    // Apply filters
    if (unread_only === "true") {
      userNotifications = userNotifications.filter((n) => !n.read);
    }

    if (priority) {
      userNotifications = userNotifications.filter(
        (n) => n.priority === priority
      );
    }

    // Sort by timestamp (newest first)
    userNotifications.sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    );

    // Apply limit
    if (limit) {
      const limitNum = parseInt(limit);
      if (limitNum > 0) {
        userNotifications = userNotifications.slice(0, limitNum);
      }
    }

    res.json({
      notifications: userNotifications,
      total: userNotifications.length,
      unread: userNotifications.filter((n) => !n.read).length,
    });
  })
);

// Send a new notification
app.post(
  "/api/notifications",
  errorHandler(async (req, res) => {
    const { error, value } = notificationSchema.validate(req.body);

    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details.map((d) => d.message),
      });
    }

    const { from, to, message, priority = "normal" } = value;

    // Validate users exist
    validateUserExists(from);
    validateUserExists(to);

    // Check if trying to send to self
    if (from === to) {
      return res.status(400).json({
        error: "Invalid recipient",
        message: "Cannot send notification to yourself",
      });
    }

    const newNotification = {
      id: nextNotificationId++,
      from,
      to,
      message,
      priority,
      timestamp: new Date().toISOString(),
      read: false,
    };

    notifications.push(newNotification);

    res.status(201).json({
      notification: newNotification,
      message: "Notification sent successfully",
    });
  })
);

// Send bulk notifications
app.post(
  "/api/notifications/bulk",
  errorHandler(async (req, res) => {
    const { from, recipients, message, priority = "normal" } = req.body;

    if (!from || !recipients || !message) {
      return res.status(400).json({
        error: "Missing required fields",
        message: "from, recipients (array), and message are required",
      });
    }

    if (!Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({
        error: "Invalid recipients",
        message: "recipients must be a non-empty array of email addresses",
      });
    }

    // Validate sender exists
    validateUserExists(from);

    const results = [];
    const errors = [];

    for (const to of recipients) {
      try {
        if (from === to) {
          errors.push({ to, error: "Cannot send to self" });
          continue;
        }

        validateUserExists(to);

        const newNotification = {
          id: nextNotificationId++,
          from,
          to,
          message,
          priority,
          timestamp: new Date().toISOString(),
          read: false,
        };

        notifications.push(newNotification);
        results.push(newNotification);
      } catch (err) {
        errors.push({ to, error: err.message });
      }
    }

    res.status(201).json({
      sent: results,
      errors,
      total_sent: results.length,
      total_errors: errors.length,
    });
  })
);

// Mark notification as read
app.put(
  "/api/notifications/:id/read",
  errorHandler(async (req, res) => {
    const { id } = req.params;
    const notificationId = parseInt(id);

    if (isNaN(notificationId)) {
      return res.status(400).json({
        error: "Invalid notification ID",
        message: "Notification ID must be a number",
      });
    }

    const notification = notifications.find((n) => n.id === notificationId);

    if (!notification) {
      return res.status(404).json({
        error: "Notification not found",
        message: `No notification found with ID: ${id}`,
      });
    }

    notification.read = true;
    notification.readAt = new Date().toISOString();

    res.json({
      notification,
      message: "Notification marked as read",
    });
  })
);

// Mark all notifications as read for a user
app.put(
  "/api/notifications/user/:userEmail/read-all",
  errorHandler(async (req, res) => {
    const { userEmail } = req.params;

    validateUserExists(userEmail);

    const userNotifications = notifications.filter(
      (n) => n.to === userEmail && !n.read
    );

    userNotifications.forEach((n) => {
      n.read = true;
      n.readAt = new Date().toISOString();
    });

    res.json({
      message: `Marked ${userNotifications.length} notifications as read`,
      updated: userNotifications.length,
    });
  })
);

// Get all notifications (admin endpoint)
app.get("/api/notifications", (req, res) => {
  const { limit, user, priority } = req.query;

  let result = [...notifications];

  if (user) {
    result = result.filter((n) => n.from === user || n.to === user);
  }

  if (priority) {
    result = result.filter((n) => n.priority === priority);
  }

  // Sort by timestamp (newest first)
  result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (limit) {
    const limitNum = parseInt(limit);
    if (limitNum > 0) {
      result = result.slice(0, limitNum);
    }
  }

  res.json({
    notifications: result,
    total: result.length,
  });
});

// Delete notification
app.delete(
  "/api/notifications/:id",
  errorHandler(async (req, res) => {
    const { id } = req.params;
    const notificationId = parseInt(id);

    if (isNaN(notificationId)) {
      return res.status(400).json({
        error: "Invalid notification ID",
        message: "Notification ID must be a number",
      });
    }

    const index = notifications.findIndex((n) => n.id === notificationId);

    if (index === -1) {
      return res.status(404).json({
        error: "Notification not found",
        message: `No notification found with ID: ${id}`,
      });
    }

    const deletedNotification = notifications.splice(index, 1)[0];

    res.json({
      message: "Notification deleted successfully",
      deleted: deletedNotification,
    });
  })
);

// Get notification statistics
app.get("/api/stats", (req, res) => {
  const { userEmail } = req.query;

  let stats = {
    total_notifications: notifications.length,
    total_users: users.filter((u) => u.active).length,
    priority_breakdown: {
      high: notifications.filter((n) => n.priority === "high").length,
      normal: notifications.filter((n) => n.priority === "normal").length,
      low: notifications.filter((n) => n.priority === "low").length,
    },
  };

  if (userEmail) {
    const userNotifications = notifications.filter((n) => n.to === userEmail);
    stats.user_stats = {
      total: userNotifications.length,
      unread: userNotifications.filter((n) => !n.read).length,
      read: userNotifications.filter((n) => n.read).length,
    };
  }

  res.json(stats);
});

// Global error handler
app.use((error, req, res, next) => {
  console.error("Error:", error.message);

  if (
    error.message.includes("not found") ||
    error.message.includes("inactive")
  ) {
    return res.status(404).json({
      error: "Resource not found",
      message: error.message,
    });
  }

  res.status(500).json({
    error: "Internal server error",
    message: "An unexpected error occurred",
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    error: "Endpoint not found",
    message: `The endpoint ${req.method} ${req.originalUrl} does not exist`,
  });
});

app.listen(PORT, () => {
  console.log(
    `🚀 Notifications API server running on http://localhost:${PORT}`
  );
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(
    `👥 Users: ${users.length} | 📨 Notifications: ${notifications.length}`
  );
  console.log("\n📋 API Endpoints:");
  console.log("=".repeat(50));
  console.log("Health & Stats:");
  console.log("  GET  /health - Server health check");
  console.log("  GET  /api/stats - Get notification statistics");
  console.log("\nUser Management:");
  console.log("  GET  /api/users - Get all active users");
  console.log("  GET  /api/users/:email - Get specific user");
  console.log("  POST /api/users - Create new user");
  console.log("\nNotifications:");
  console.log("  GET  /api/notifications/:userEmail - Get user notifications");
  console.log("  POST /api/notifications - Send notification");
  console.log("  POST /api/notifications/bulk - Send bulk notifications");
  console.log("  PUT  /api/notifications/:id/read - Mark as read");
  console.log(
    "  PUT  /api/notifications/user/:userEmail/read-all - Mark all as read"
  );
  console.log("  GET  /api/notifications - Get all notifications (admin)");
  console.log("  DELETE /api/notifications/:id - Delete notification");
  console.log("=".repeat(50));
});
