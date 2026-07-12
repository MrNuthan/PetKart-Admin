import { NavLink, useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  FolderTree,
  ShoppingCart,
  Heart,
  Users,
  MessageSquare,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: ShoppingBag, label: "Orders", path: "/orders" },
  { icon: Package, label: "Products", path: "/products" },
  { icon: FolderTree, label: "Categories", path: "/categories" },
  { icon: ShoppingCart, label: "Carts", path: "/carts" },
  { icon: Heart, label: "Favorites", path: "/favorites" },
  { icon: Users, label: "Users", path: "/users" },
  { icon: MessageSquare, label: "Reviews", path: "/reviews" },
];

export function Sidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-screen sticky top-0 z-40 text-slate-300">
      {/* Brand Header — no logo, text only */}
      <div className="px-7 py-7 border-b border-slate-800/80">
        <Link to="/" className="flex flex-col gap-1 group select-none">
          <span className="text-[1.65rem] font-black tracking-tight text-white leading-none font-sans">
            PetKart<span className="text-emerald-400">Admin</span>
          </span>
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.28em] mt-1">
            Management Suite
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.25em] px-4 pb-3">
          Main Menu
        </p>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 group",
                isActive
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/25"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    "w-4 h-4 shrink-0 transition-transform duration-200",
                    isActive ? "text-white" : "text-slate-500 group-hover:text-white group-hover:scale-110"
                  )}
                />
                <span className="flex-1 truncate">{item.label}</span>
                {isActive && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-slate-800/80">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-slate-400 hover:bg-rose-900/30 hover:text-rose-400 transition-all group"
        >
          <LogOut className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
