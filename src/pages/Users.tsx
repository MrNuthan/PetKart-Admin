import React, { useEffect, useState } from "react";
import { Mail, Calendar, ShoppingBag, MoreVertical, Search, Shield } from "lucide-react";
import { motion } from "motion/react";
import { useSearchParams } from "react-router-dom";
import { adminService, type AdminUser } from "../services/adminService";

export default function Users() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .fetchUsers()
      .then(setUsers)
      .catch((err) => console.error("Failed to load users", err))
      .finally(() => setLoading(false));
  }, []);

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-serif font-black tracking-tight text-indigo-900">User Directory</h2>
          <p className="text-slate-500 text-sm mt-1">View and manage registered customer and administrator accounts.</p>
        </div>
        <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full font-medium">
          {users.length} registered users
        </span>
      </div>

      {/* Search display (driven by global search bar) */}
      {search && (
        <p className="text-sm text-slate-500">
          Showing results for <span className="font-semibold text-slate-700">"{search}"</span>
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredUsers.map((user, i) => (
          <motion.div
            key={user.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative group"
          >
            {user.is_staff && (
              <div className="absolute top-4 right-4 flex items-center gap-1 px-2 py-1 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                <Shield className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">
                  Admin
                </span>
              </div>
            )}

            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xl">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100">
                  {user.name}
                </h3>
                <p className="text-xs text-slate-500">@{user.username}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                <Mail className="w-4 h-4" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                <Calendar className="w-4 h-4" />
                <span>Joined {formatDate(user.date_joined)}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                <ShoppingBag className="w-4 h-4" />
                <span>{user.order_count} orders placed</span>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                    user.is_active
                      ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20"
                      : "bg-rose-50 text-rose-600 dark:bg-rose-900/20"
                  }`}
                >
                  {user.is_active ? "Active" : "Inactive"}
                </span>
                {user.phone && (
                  <span className="text-xs text-slate-400 ml-auto">📞 {user.phone}</span>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
          <h3 className="text-lg font-medium">No users found</h3>
          <p className="text-slate-500 mt-1">Try adjusting your search.</p>
        </div>
      )}
    </div>
  );
}
