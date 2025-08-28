import React, { useState, useEffect } from "react";
import {
  Bell,
  Send,
  Trash2,
  Mail,
  MailOpen,
  User,
  Clock,
  Users,
  AlertCircle,
  CheckCircle,
  Info,
  Star,
} from "lucide-react";
import axios from "axios";

const API_BASE = "http://localhost:3002/api";

interface Notification {
  id: number;
  from: string;
  to: string;
  message: string;
  timestamp: string;
  read: boolean;
  priority?: "low" | "normal" | "high";
  readAt?: string;
}

interface User {
  id: number;
  email: string;
  name: string;
  active: boolean;
}

interface ApiResponse<T> {
  notifications?: T[];
  notification?: T;
  total?: number;
  unread?: number;
  message?: string;
}

interface NotificationStats {
  total_notifications: number;
  total_users: number;
  priority_breakdown: {
    high: number;
    normal: number;
    low: number;
  };
  user_stats?: {
    total: number;
    unread: number;
    read: number;
  };
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [currentUser, setCurrentUser] = useState("user1@company.com");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState({ unread_only: false, priority: "" });

  // Form state for sending new notification
  const [newMessage, setNewMessage] = useState({
    from: "user1@company.com",
    to: "",
    message: "",
    priority: "normal" as "low" | "normal" | "high",
  });

  // Bulk message state
  const [bulkMessage, setBulkMessage] = useState({
    from: "user1@company.com",
    recipients: [] as string[],
    message: "",
    priority: "normal" as "low" | "normal" | "high",
  });
  const [showBulkForm, setShowBulkForm] = useState(false);

  // Load users
  const loadUsers = async () => {
    try {
      const response = await axios.get(`${API_BASE}/users`);
      setUsers(response.data);
    } catch (err) {
      console.error("Error loading users:", err);
    }
  };

  // Load stats
  const loadStats = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/stats?userEmail=${currentUser}`
      );
      setStats(response.data);
    } catch (err) {
      console.error("Error loading stats:", err);
    }
  };

  // Load notifications for current user
  const loadNotifications = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filter.unread_only) params.append("unread_only", "true");
      if (filter.priority) params.append("priority", filter.priority);

      const response = await axios.get(
        `${API_BASE}/notifications/${currentUser}?${params.toString()}`
      );

      const data: ApiResponse<Notification> = response.data;
      setNotifications(data.notifications || []);
      setError("");
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message ||
        "Failed to load notifications. Make sure the server is running on port 3001.";
      setError(errorMessage);
      console.error("Error loading notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  // Clear messages after delay
  const clearMessages = () => {
    setTimeout(() => {
      setError("");
      setSuccess("");
    }, 5000);
  };

  // Send new notification
  const sendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.to || !newMessage.message) {
      setError("Please fill in all fields");
      clearMessages();
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(
        `${API_BASE}/notifications`,
        newMessage
      );
      setNewMessage({ ...newMessage, to: "", message: "" });
      setError("");
      setSuccess(response.data.message || "Notification sent successfully!");

      // Reload notifications and stats
      if (newMessage.to === currentUser) {
        loadNotifications();
      }
      loadStats();
      clearMessages();
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Failed to send notification";
      setError(errorMessage);
      console.error("Error sending notification:", err);
      clearMessages();
    } finally {
      setLoading(false);
    }
  };

  // Send bulk notifications
  const sendBulkNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkMessage.recipients.length === 0 || !bulkMessage.message) {
      setError("Please select recipients and enter a message");
      clearMessages();
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(
        `${API_BASE}/notifications/bulk`,
        bulkMessage
      );
      setBulkMessage({ ...bulkMessage, recipients: [], message: "" });
      setError("");
      setSuccess(
        `Sent ${response.data.total_sent} notifications successfully!`
      );

      // Reload notifications and stats if current user is in recipients
      if (bulkMessage.recipients.includes(currentUser)) {
        loadNotifications();
      }
      loadStats();
      setShowBulkForm(false);
      clearMessages();
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Failed to send bulk notifications";
      setError(errorMessage);
      console.error("Error sending bulk notifications:", err);
      clearMessages();
    } finally {
      setLoading(false);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      await axios.put(`${API_BASE}/notifications/user/${currentUser}/read-all`);
      loadNotifications();
      loadStats();
      setSuccess("All notifications marked as read");
      clearMessages();
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Failed to mark all as read";
      setError(errorMessage);
      clearMessages();
    }
  };

  // Mark notification as read
  const markAsRead = async (id: number) => {
    try {
      await axios.put(`${API_BASE}/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id
            ? { ...n, read: true, readAt: new Date().toISOString() }
            : n
        )
      );
      loadStats();
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Failed to mark as read";
      setError(errorMessage);
      clearMessages();
      console.error("Error marking as read:", err);
    }
  };

  // Delete notification
  const deleteNotification = async (id: number) => {
    try {
      await axios.delete(`${API_BASE}/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      loadStats();
      setSuccess("Notification deleted");
      clearMessages();
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message || "Failed to delete notification";
      setError(errorMessage);
      clearMessages();
      console.error("Error deleting notification:", err);
    }
  };

  // Priority badge component
  const PriorityBadge = ({ priority }: { priority: string }) => {
    const badges = {
      high: { color: "bg-red-100 text-red-800", icon: AlertCircle },
      normal: { color: "bg-blue-100 text-blue-800", icon: Info },
      low: { color: "bg-gray-100 text-gray-800", icon: CheckCircle },
    };

    const config = badges[priority as keyof typeof badges] || badges.normal;
    const Icon = config.icon;

    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}
      >
        <Icon className="w-3 h-3 mr-1" />
        {priority}
      </span>
    );
  };

  useEffect(() => {
    loadUsers();
    loadNotifications();
    loadStats();
  }, [currentUser]);

  useEffect(() => {
    loadNotifications();
  }, [filter]);

  // Update form sender when current user changes
  useEffect(() => {
    setNewMessage((prev) => ({ ...prev, from: currentUser }));
    setBulkMessage((prev) => ({ ...prev, from: currentUser }));
  }, [currentUser]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Bell className="h-6 w-6" />
            Notifications
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1">
                {unreadCount}
              </span>
            )}
          </h1>
          <p className="text-gray-600">
            Send and receive messages between accounts
          </p>
        </div>

        {/* User Selector */}
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">
            Current User:
          </label>
          <select
            value={currentUser}
            onChange={(e) => setCurrentUser(e.target.value)}
            className="input-field min-w-0"
          >
            {users.map((user) => (
              <option key={user.id} value={user.email}>
                {user.name} ({user.email})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card p-4">
            <div className="flex items-center">
              <Bell className="h-8 w-8 text-blue-500" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">
                  Total Notifications
                </p>
                <p className="text-lg font-semibold text-gray-900">
                  {stats.user_stats?.total || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center">
              <MailOpen className="h-8 w-8 text-green-500" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Unread</p>
                <p className="text-lg font-semibold text-gray-900">
                  {stats.user_stats?.unread || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-purple-500" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">
                  Active Users
                </p>
                <p className="text-lg font-semibold text-gray-900">
                  {stats.total_users}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center">
              <Star className="h-8 w-8 text-orange-500" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">
                  High Priority
                </p>
                <p className="text-lg font-semibold text-gray-900">
                  {stats.priority_breakdown?.high || 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error and Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded flex items-center">
          <CheckCircle className="h-5 w-5 mr-2" />
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Send Message Form */}
        <div className="lg:col-span-1 space-y-4">
          {/* Individual Message Form */}
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <Send className="h-5 w-5" />
              Send Notification
            </h3>

            <form onSubmit={sendNotification} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  From
                </label>
                <input
                  type="email"
                  value={newMessage.from}
                  onChange={(e) =>
                    setNewMessage({ ...newMessage, from: e.target.value })
                  }
                  className="input-field w-full"
                  placeholder="sender@company.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  To
                </label>
                <select
                  value={newMessage.to}
                  onChange={(e) =>
                    setNewMessage({ ...newMessage, to: e.target.value })
                  }
                  className="input-field w-full"
                  required
                >
                  <option value="">Select recipient...</option>
                  {users
                    .filter((user) => user.email !== newMessage.from)
                    .map((user) => (
                      <option key={user.id} value={user.email}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  value={newMessage.priority}
                  onChange={(e) =>
                    setNewMessage({
                      ...newMessage,
                      priority: e.target.value as "low" | "normal" | "high",
                    })
                  }
                  className="input-field w-full"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message
                </label>
                <textarea
                  value={newMessage.message}
                  onChange={(e) =>
                    setNewMessage({ ...newMessage, message: e.target.value })
                  }
                  className="input-field w-full"
                  rows={3}
                  placeholder="Enter your message..."
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <Send className="h-4 w-4" />
                {loading ? "Sending..." : "Send Notification"}
              </button>
            </form>
          </div>

          {/* Bulk Message Toggle */}
          <div className="card p-4">
            <button
              onClick={() => setShowBulkForm(!showBulkForm)}
              className="btn-secondary w-full flex items-center justify-center gap-2"
            >
              <Users className="h-4 w-4" />
              {showBulkForm ? "Hide" : "Show"} Bulk Message
            </button>
          </div>

          {/* Bulk Message Form */}
          {showBulkForm && (
            <div className="card p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                <Users className="h-5 w-5" />
                Send Bulk Notification
              </h3>

              <form onSubmit={sendBulkNotification} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Recipients
                  </label>
                  <div className="space-y-2 max-h-32 overflow-y-auto border rounded p-2">
                    {users
                      .filter((user) => user.email !== bulkMessage.from)
                      .map((user) => (
                        <label key={user.id} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={bulkMessage.recipients.includes(
                              user.email
                            )}
                            onChange={(e) => {
                              const recipients = e.target.checked
                                ? [...bulkMessage.recipients, user.email]
                                : bulkMessage.recipients.filter(
                                    (r) => r !== user.email
                                  );
                              setBulkMessage({ ...bulkMessage, recipients });
                            }}
                            className="mr-2"
                          />
                          <span className="text-sm">
                            {user.name} ({user.email})
                          </span>
                        </label>
                      ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {bulkMessage.recipients.length} recipient(s) selected
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={bulkMessage.priority}
                    onChange={(e) =>
                      setBulkMessage({
                        ...bulkMessage,
                        priority: e.target.value as "low" | "normal" | "high",
                      })
                    }
                    className="input-field w-full"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message
                  </label>
                  <textarea
                    value={bulkMessage.message}
                    onChange={(e) =>
                      setBulkMessage({
                        ...bulkMessage,
                        message: e.target.value,
                      })
                    }
                    className="input-field w-full"
                    rows={3}
                    placeholder="Enter bulk message..."
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || bulkMessage.recipients.length === 0}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  <Send className="h-4 w-4" />
                  {loading
                    ? "Sending..."
                    : `Send to ${bulkMessage.recipients.length} Recipients`}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Notifications List */}
        <div className="lg:col-span-2">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Notifications for{" "}
                {users.find((u) => u.email === currentUser)?.name ||
                  currentUser}
              </h3>

              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="btn-secondary text-sm"
                  >
                    Mark All Read
                  </button>
                )}
                <button
                  onClick={loadNotifications}
                  disabled={loading}
                  className="btn-secondary"
                >
                  {loading ? "Loading..." : "Refresh"}
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">
                  Show:
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={filter.unread_only}
                    onChange={(e) =>
                      setFilter({ ...filter, unread_only: e.target.checked })
                    }
                    className="mr-1"
                  />
                  <span className="text-sm">Unread Only</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">
                  Priority:
                </label>
                <select
                  value={filter.priority}
                  onChange={(e) =>
                    setFilter({ ...filter, priority: e.target.value })
                  }
                  className="text-sm border rounded px-2 py-1"
                >
                  <option value="">All</option>
                  <option value="high">High</option>
                  <option value="normal">Normal</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            {loading && notifications.length === 0 ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                <p className="text-gray-500 mt-2">Loading notifications...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-8">
                <Bell className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">
                  {filter.unread_only || filter.priority
                    ? "No notifications match your filters"
                    : "No notifications found"}
                </p>
                {(filter.unread_only || filter.priority) && (
                  <button
                    onClick={() =>
                      setFilter({ unread_only: false, priority: "" })
                    }
                    className="btn-secondary mt-2"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 border rounded-lg transition-all duration-200 hover:shadow-md ${
                      notification.read
                        ? "bg-gray-50 border-gray-200"
                        : "bg-blue-50 border-blue-200 shadow-sm"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <User className="h-4 w-4 text-gray-500" />
                          <span className="font-medium text-gray-900">
                            {users.find((u) => u.email === notification.from)
                              ?.name || notification.from}
                          </span>
                          <span className="text-sm text-gray-500">
                            ({notification.from})
                          </span>

                          {notification.priority && (
                            <PriorityBadge priority={notification.priority} />
                          )}

                          {!notification.read && (
                            <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">
                              New
                            </span>
                          )}
                        </div>

                        <p className="text-gray-800 mb-3 leading-relaxed">
                          {notification.message}
                        </p>

                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>
                              Sent:{" "}
                              {new Date(
                                notification.timestamp
                              ).toLocaleString()}
                            </span>
                          </div>

                          {notification.read && notification.readAt && (
                            <div className="flex items-center gap-1">
                              <MailOpen className="h-3 w-3" />
                              <span>
                                Read:{" "}
                                {new Date(notification.readAt).toLocaleString()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        {!notification.read && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            className="p-2 text-blue-600 hover:bg-blue-100 rounded-full transition-colors"
                            title="Mark as read"
                          >
                            <MailOpen className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteNotification(notification.id)}
                          className="p-2 text-red-600 hover:bg-red-100 rounded-full transition-colors"
                          title="Delete notification"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Enhanced API Testing Info */}
      <div className="card p-6 bg-gradient-to-r from-blue-50 to-indigo-50">
        <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
          <Info className="h-5 w-5" />
          API Testing Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">
              Server Information
            </h4>
            <div className="text-sm text-gray-600 space-y-1">
              <p>
                <strong>Base URL:</strong> http://localhost:3001
              </p>
              <p>
                <strong>Health Check:</strong> GET /health
              </p>
              <p>
                <strong>Statistics:</strong> GET /api/stats
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-gray-900 mb-2">Quick Setup</h4>
            <div className="text-sm text-gray-600 space-y-1">
              <p>
                1. <code className="bg-gray-200 px-1 rounded">cd backend</code>
              </p>
              <p>
                2. <code className="bg-gray-200 px-1 rounded">npm install</code>
              </p>
              <p>
                3. <code className="bg-gray-200 px-1 rounded">npm start</code>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <h4 className="font-medium text-gray-900 mb-3">
            Available Endpoints
          </h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">
                User Management
              </h5>
              <ul className="text-xs text-gray-600 space-y-1 bg-white p-3 rounded border">
                <li>• GET /api/users - List active users</li>
                <li>• GET /api/users/:email - Get user details</li>
                <li>• POST /api/users - Create new user</li>
              </ul>
            </div>

            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">
                Notifications
              </h5>
              <ul className="text-xs text-gray-600 space-y-1 bg-white p-3 rounded border">
                <li>
                  • GET /api/notifications/:email - Get user notifications
                </li>
                <li>• POST /api/notifications - Send notification</li>
                <li>
                  • POST /api/notifications/bulk - Send bulk notifications
                </li>
                <li>• PUT /api/notifications/:id/read - Mark as read</li>
                <li>
                  • PUT /api/notifications/user/:email/read-all - Mark all read
                </li>
                <li>• DELETE /api/notifications/:id - Delete notification</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-4 p-4 bg-yellow-50 rounded-lg">
          <p className="text-sm text-yellow-800">
            <strong>💡 Tip:</strong> Check the README.md file for comprehensive
            Postman testing instructions with example requests and expected
            responses.
          </p>
        </div>
      </div>
    </div>
  );
}
