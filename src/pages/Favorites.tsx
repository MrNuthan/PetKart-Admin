import React, { useEffect, useState } from "react";
import { Trash2, Search, Heart, Calendar } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { adminService, type AdminFavorite } from "../services/adminService";

export default function Favorites() {
  const [favorites, setFavorites] = useState<AdminFavorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";

  useEffect(() => {
    adminService
      .fetchFavorites()
      .then(setFavorites)
      .catch((err) => console.error("Failed to load favorites", err))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to remove this item from user's favorites?")) return;
    try {
      await adminService.deleteFavorite(id);
      setFavorites(favorites.filter((f) => f.id !== id));
    } catch (err) {
      console.error("Failed to delete favorite", err);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const filteredFavorites = favorites.filter((f) =>
    f.user_email.toLowerCase().includes(search.toLowerCase()) ||
    f.product_name.toLowerCase().includes(search.toLowerCase())
  );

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
          <h2 className="text-3xl font-serif font-black tracking-tight text-indigo-900">User Wishlists</h2>
          <p className="text-slate-500 text-sm mt-1">
            Monitor user favorites and popular product bookmarks.
            {search && <span className="ml-2 text-indigo-600 font-semibold">Filtering: "{search}"</span>}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">ID</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Customer</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Product Bookmark</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Price</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Date Bookmarked</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredFavorites.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400 font-medium">
                    No wishlist favorites found.
                  </td>
                </tr>
              ) : (
                filteredFavorites.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="p-6 text-sm text-slate-500 font-semibold">#{f.id}</td>
                    <td className="p-6 text-sm font-bold text-slate-900">{f.user_email}</td>
                    <td className="p-6 text-sm font-bold text-indigo-900 flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                      <span>{f.product_name}</span>
                    </td>
                    <td className="p-6 text-sm text-slate-900 font-bold">₹{f.product_price}</td>
                    <td className="p-6 text-sm text-slate-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span>{formatDate(f.created_at)}</span>
                      </div>
                    </td>
                    <td className="p-6 text-right">
                      <button
                        onClick={() => handleDelete(f.id)}
                        className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
