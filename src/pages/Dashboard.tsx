import React, { useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  Package,
  Clock,
  BookOpen,
  ChevronDown,
  Calendar,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import { adminService, type Analytics, type AdminOrder } from "../services/adminService";

// ─── Revenue filter options ───────────────────────────────
type FilterKey = "today" | "7d" | "30d" | "monthly" | "quarterly" | "yearly";
const FILTER_OPTIONS: { key: FilterKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "monthly", label: "Monthly" },
  { key: "quarterly", label: "Quarterly" },
  { key: "yearly", label: "Yearly" },
];

// ─── Build chart data from orders for a given filter ─────
function buildChartData(
  orders: AdminOrder[],
  filter: FilterKey
): { name: string; sales: number; date: string }[] {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  // helper: days ago
  const daysAgo = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };

  // Aggregate by key fn
  const aggregate = (
    buckets: string[],
    labelFn: (b: string) => string,
    dateFn: (o: AdminOrder) => string | null
  ) => {
    const map: Record<string, number> = {};
    buckets.forEach((b) => (map[b] = 0));
    orders
      .filter((o) => o.status !== "Cancelled")
      .forEach((o) => {
        const key = dateFn(o);
        if (key && map[key] !== undefined) map[key] += Number(o.total_amount);
      });
    return buckets.map((b) => ({
      name: labelFn(b),
      sales: map[b],
      date: b,
    }));
  };

  if (filter === "today") {
    const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
    return aggregate(
      hours,
      (h) => `${h}:00`,
      (o) => {
        const d = new Date(o.created_at);
        if (d.toISOString().slice(0, 10) !== todayStr) return null;
        return String(d.getHours()).padStart(2, "0");
      }
    );
  }

  if (filter === "7d") {
    const days = Array.from({ length: 7 }, (_, i) => daysAgo(6 - i));
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return aggregate(
      days,
      (d) => dayNames[new Date(d).getDay()],
      (o) => o.created_at.slice(0, 10)
    );
  }

  if (filter === "30d") {
    const days = Array.from({ length: 30 }, (_, i) => daysAgo(29 - i));
    return aggregate(
      days,
      (d) => {
        const dd = new Date(d);
        return `${dd.getDate()} ${dd.toLocaleString("en", { month: "short" })}`;
      },
      (o) => o.created_at.slice(0, 10)
    );
  }

  if (filter === "monthly") {
    const months: string[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return aggregate(
      months,
      (m) => monthNames[parseInt(m.split("-")[1]) - 1],
      (o) => o.created_at.slice(0, 7)
    );
  }

  if (filter === "quarterly") {
    const quarters: string[] = [];
    for (let i = 3; i >= 0; i--) {
      const q = Math.floor(now.getMonth() / 3) - i;
      const yr = now.getFullYear() + Math.floor(q / 4);
      const qi = ((q % 4) + 4) % 4;
      quarters.push(`${yr}-Q${qi + 1}`);
    }
    return aggregate(
      quarters,
      (q) => q.split("-")[1] + " " + q.split("-")[0],
      (o) => {
        const d = new Date(o.created_at);
        return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;
      }
    );
  }

  // yearly — last 5 years
  const years = Array.from({ length: 5 }, (_, i) =>
    String(now.getFullYear() - 4 + i)
  );
  return aggregate(
    years,
    (y) => y,
    (o) => o.created_at.slice(0, 4)
  );
}

// ─── Component ────────────────────────────────────────────
export default function Dashboard() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState<FilterKey>("7d");
  const [filterOpen, setFilterOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    adminService
      .fetchAnalytics()
      .then(setAnalytics)
      .catch(() => setError("Failed to load dashboard data."));

    adminService
      .fetchOrders()
      .then(setOrders)
      .catch(() => {});
  }, []);

  const chartData = useMemo(
    () => (orders.length > 0 ? buildChartData(orders, filter) : analytics?.salesData ?? []),
    [orders, filter, analytics]
  );

  const currentFilterLabel =
    FILTER_OPTIONS.find((f) => f.key === filter)?.label ?? "Last 7 Days";

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-rose-400 font-medium">{error}</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading analytics...</p>
        </div>
      </div>
    );
  }

  const stats = [
    { label: "Total Revenue", value: `₹${analytics.totalRevenue.toLocaleString("en-IN")}`, icon: TrendingUp, color: "bg-indigo-50 text-indigo-600" },
    { label: "Total Orders", value: analytics.totalOrders.toLocaleString(), icon: ShoppingBag, color: "bg-emerald-50 text-emerald-600" },
    { label: "Total Users", value: analytics.totalUsers.toLocaleString(), icon: Users, color: "bg-violet-50 text-violet-600" },
    { label: "Total Products", value: analytics.totalProducts.toLocaleString(), icon: Package, color: "bg-amber-50 text-amber-600" },
  ];

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const statusColors: Record<string, string> = {
    Placed: "bg-blue-100 text-blue-700",
    Packed: "bg-indigo-100 text-indigo-700",
    Shipped: "bg-amber-100 text-amber-700",
    "Out for Delivery": "bg-orange-100 text-orange-700",
    Delivered: "bg-emerald-100 text-emerald-700",
    Cancelled: "bg-rose-100 text-rose-700",
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-serif font-black tracking-tight text-indigo-900">Dashboard Overview</h2>
        <p className="text-slate-500 text-sm mt-1">Monitor your store's sales, inventory, and reviews metrics.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.4 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-2xl ${stat.color.split(" ")[0]}`}>
                <stat.icon className={`w-5 h-5 ${stat.color.split(" ")[1]}`} />
              </div>
            </div>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{stat.label}</p>
            <p className="text-3xl font-black mt-1 tracking-tight text-slate-900">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Revenue Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 p-8 bg-white rounded-3xl border border-slate-200 shadow-sm"
        >
          {/* Chart Header — filter + ledger button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Revenue Growth</h3>
              <p className="text-sm text-slate-500 mt-0.5">{currentFilterLabel} performance</p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {/* Period filter dropdown */}
              <div className="relative">
                <button
                  onClick={() => setFilterOpen((v) => !v)}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-semibold text-slate-700 transition-colors select-none"
                >
                  <Calendar className="w-4 h-4 text-slate-500" />
                  <span>{currentFilterLabel}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${filterOpen ? "rotate-180" : ""}`} />
                </button>
                {filterOpen && (
                  <div className="absolute right-0 top-full mt-2 w-44 bg-white border border-slate-100 rounded-2xl shadow-xl shadow-slate-200/60 z-20 py-1 overflow-hidden">
                    {FILTER_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        onClick={() => { setFilter(opt.key); setFilterOpen(false); }}
                        className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${
                          filter === opt.key
                            ? "bg-indigo-50 text-indigo-700 font-bold"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Download Ledger */}
              <button
                onClick={() => navigate("/ledger")}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.97]"
              >
                <BookOpen className="w-4 h-4" />
                Download Ledger
              </button>
            </div>
          </div>

          {/* Chart */}
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.5} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#94a3b8", fontWeight: 600 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#94a3b8", fontWeight: 600 }}
                  dx={-10}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <Tooltip
                  cursor={{ stroke: "#4f46e5", strokeWidth: 2, strokeDasharray: "5 5" }}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "none",
                    borderRadius: "12px",
                    boxShadow: "0 10px 15px -3px rgba(0,0,0,0.15)",
                    padding: "12px 16px",
                  }}
                  itemStyle={{ color: "#fff", fontWeight: 700 }}
                  labelStyle={{ color: "#94a3b8", marginBottom: "4px", fontSize: "10px", textTransform: "uppercase", fontWeight: 800 }}
                  formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Revenue"]}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorSales)"
                  animationDuration={700}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="p-8 bg-white rounded-3xl border border-slate-200 shadow-sm"
        >
          <h3 className="text-xl font-bold mb-6 text-slate-900">Recent Orders</h3>
          <div className="space-y-5">
            {analytics.recentActivity.length === 0 ? (
              <p className="text-sm text-slate-400">No recent activity</p>
            ) : (
              analytics.recentActivity.map((activity, i) => (
                <motion.div
                  key={activity.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + i * 0.08 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      #{activity.id} — {activity.customer}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs font-semibold text-slate-600">
                        ₹{activity.amount.toLocaleString("en-IN")}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${statusColors[activity.status] ?? "bg-slate-100 text-slate-500"}`}>
                        {activity.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-medium mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTimeAgo(activity.created_at)}
                    </p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
