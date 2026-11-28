import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { notificationService } from "../../services/notification.service.js";
import "../../pages/notifications/Notifications.css";

function timeAgo(iso) {
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString();
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  async function loadCount() {
    try {
      const res = await notificationService.unreadCount();
      setUnreadCount(res.count ?? 0);
    } catch {
      /* ignore */
    }
  }

  async function loadList() {
    setLoading(true);
    try {
      const res = await notificationService.list({ limit: 10 });
      setNotifications(Array.isArray(res) ? res : (res.data ?? []));
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }

  // Load count on mount + refresh every 60s
  useEffect(() => {
    loadCount();
    const interval = setInterval(loadCount, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Load list when opened
  useEffect(() => {
    if (open) {
      loadList();
      loadCount();
    }
  }, [open]);

  // Click outside closes
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  async function handleClick(n) {
    try {
      if (!n.is_read) {
        await notificationService.markRead(n.id);
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      /* ignore */
    }
    setOpen(false);
    if (n.link_url) {
      navigate(n.link_url);
    }
  }

  async function handleMarkAll() {
    try {
      await notificationService.markAllRead();
      setUnreadCount(0);
      setNotifications((list) => list.map((n) => ({ ...n, is_read: true })));
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="bell-wrap" ref={dropdownRef}>
      <button
        type="button"
        className="bell-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="bell-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="bell-dropdown">
          <div className="bell-dropdown-header">
            <span className="bell-dropdown-title">Notifications</span>
            {unreadCount > 0 && (
              <button
                className="bell-dropdown-markall"
                onClick={handleMarkAll}
                type="button"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="bell-dropdown-list">
            {loading ? (
              <div className="bell-empty">Loading…</div>
            ) : notifications.length === 0 ? (
              <div className="bell-empty">You're all caught up 🎉</div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={`bell-item${!n.is_read ? " bell-item--unread" : ""}`}
                  onClick={() => handleClick(n)}
                >
                  <div className="bell-item-title">{n.title}</div>
                  <div className="bell-item-body">{n.body}</div>
                  <div className="bell-item-time">{timeAgo(n.created_at)}</div>
                </button>
              ))
            )}
          </div>

          <div className="bell-footer">
            <Link
              to="/notifications"
              className="bell-footer-link"
              onClick={() => setOpen(false)}
            >
              View all notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
