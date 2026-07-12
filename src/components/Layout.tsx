import React, { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useSearchParams, Link, useNavigate } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import {
  Bell,
  Search,
  User,
  X,
  Package,
  ShoppingBag,
  AlertTriangle,
  CheckCircle,
  CreditCard,
  Star,
  UserPlus,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "../context/AuthContext";
import { notificationService, type SystemNotification } from "../services/notificationService";

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const searchValue = searchParams.get("search") ?? "";

  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  // Redesigned to force Light Mode as requested by the user
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    localStorage.setItem("admin_theme", "light");
  }, []);

  // Fetch dynamic notifications on mount & every 30 seconds
  const loadNotifications = async () => {
    const data = await notificationService.fetchNotifications();
    setNotifications(data);
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close notification dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchParams(
      (prev) => {
        if (val) {
          prev.set("search", val);
        } else {
          prev.delete("search");
        }
        return prev;
      },
      { replace: true }
    );
  };

  const handleMarkAllRead = async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    notificationService.markAllAsRead(unreadIds);
    await loadNotifications();
  };

  const handleMarkSingleRead = async (id: string) => {
    notificationService.markAsRead(id);
    await loadNotifications();
  };

  const handleDismiss = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    notificationService.dismissNotification(id);
    await loadNotifications();
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const displayName = user
    ? `${user.first_name} ${user.last_name}`.trim() || user.username
    : "Admin";

  // Initials for dynamic avatar check
  const initials = user
    ? `${user.first_name?.charAt(0) || ""}${user.last_name?.charAt(0) || ""}`.toUpperCase() || user.username.charAt(0).toUpperCase()
    : "AD";

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "new_order":
        return <ShoppingBag className="w-4 h-4 text-indigo-600" />;
      case "order_delivered":
        return <CheckCircle className="w-4 h-4 text-emerald-600" />;
      case "payment_received":
        return <CreditCard className="w-4 h-4 text-green-600" />;
      case "low_stock":
        return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case "new_review":
        return <Star className="w-4 h-4 text-yellow-600" />;
      case "new_user":
        return <UserPlus className="w-4 h-4 text-violet-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-500" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case "new_order":
        return "bg-indigo-50";
      case "order_delivered":
        return "bg-emerald-50";
      case "payment_received":
        return "bg-green-50";
      case "low_stock":
        return "bg-amber-50";
      case "new_review":
        return "bg-yellow-50";
      case "new_user":
        return "bg-violet-50";
      default:
        return "bg-slate-50";
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    try {
      const diff = Date.now() - new Date(dateStr).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return "Just now";
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      if (days === 1) return "Yesterday";
      return `${days}d ago`;
    } catch {
      return "Recently";
    }
  };

  // Saved client-side avatar image path
  const localAvatar = user ? localStorage.getItem(`petkart_admin_avatar_${user.id}`) : null;

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] text-slate-900 selection:bg-amber-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/60 flex items-center justify-between gap-3 px-6 sticky top-0 z-30 flex-nowrap">
          {/* Global Search */}
          <div className="relative flex-1 max-w-[180px] sm:max-w-xs md:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search..."
              value={searchValue}
              onChange={handleSearchChange}
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border border-transparent focus:border-indigo-500/30 rounded-xl text-sm transition-all outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
            {searchValue && (
              <button
                onClick={() =>
                  setSearchParams((prev) => { prev.delete("search"); return prev; }, { replace: true })
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                id="notification-bell-btn"
                onClick={() => setShowNotifications((v) => !v)}
                className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-all relative active:scale-95"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 bg-indigo-600 rounded-full border-2 border-white" />
                )}
              </button>

              {/* Notification Dropdown */}
              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl shadow-slate-200/60 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2"
                  >
                    {/* Panel Header */}
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-indigo-600" />
                        <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                        {unreadCount > 0 && (
                          <span className="text-[10px] font-bold bg-indigo-600 text-white px-1.5 py-0.5 rounded-full">
                            {unreadCount}
                          </span>
                        )}
                      </div>
                      {notifications.length > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    {/* Notifications List */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
                      {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 gap-3 text-center px-4">
                          <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center border border-slate-100/50">
                            <Bell className="w-5 h-5 text-slate-300" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-700">All caught up!</p>
                            <p className="text-xs text-slate-400 mt-0.5">No recent store activities recorded.</p>
                          </div>
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => handleMarkSingleRead(notif.id)}
                            className={`flex items-start gap-3 px-5 py-4 hover:bg-slate-50/80 transition-colors cursor-pointer ${
                              !notif.read ? "bg-slate-50/30" : "opacity-70"
                            }`}
                          >
                            <div className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${getNotificationColor(notif.type)}`}>
                              {getNotificationIcon(notif.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-900 leading-snug">
                                {notif.title}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                                {notif.description}
                              </p>
                              <p className="text-[10px] text-slate-400 font-medium mt-1">
                                {formatTimeAgo(notif.time)}
                              </p>
                            </div>
                            <div className="flex flex-col items-center justify-center gap-2 shrink-0">
                              <button
                                onClick={(e) => handleDismiss(e, notif.id)}
                                className="p-1 hover:bg-slate-100 rounded text-slate-300 hover:text-slate-600 transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                              {!notif.read && (
                                <span className="w-2 h-2 bg-indigo-600 rounded-full" />
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="h-6 w-px bg-slate-200 mx-1" />

            {/* User Info / Profile Avatar Link */}
            <Link
              to="/profile"
              className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-slate-50 transition-all cursor-pointer group select-none shrink-0"
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold leading-none text-slate-800 group-hover:text-indigo-600 transition-colors">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mt-1">
                  Admin
                </p>
              </div>
              <div className="w-9 h-9 overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
                {localAvatar ? (
                  <img src={localAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs font-bold text-white leading-none">{initials}</span>
                )}
              </div>
            </Link>
          </div>
        </header>

        <main className="p-8 flex-1 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
