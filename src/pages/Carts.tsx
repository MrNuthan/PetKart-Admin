import React, { useEffect, useState } from "react";
import { Trash2, Search, ShoppingCart, Calendar, ChevronDown, ChevronUp } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { adminService, type AdminCart } from "../services/adminService";

export default function Carts() {
  const [carts, setCarts] = useState<AdminCart[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";
  const [expandedCartId, setExpandedCartId] = useState<number | null>(null);

  useEffect(() => {
    adminService
      .fetchCarts()
      .then(setCarts)
      .catch((err) => console.error("Failed to load carts", err))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this shopping cart?")) return;
    try {
      await adminService.deleteCart(id);
      setCarts(carts.filter((c) => c.id !== id));
      if (expandedCartId === id) setExpandedCartId(null);
    } catch (err) {
      console.error("Failed to delete cart", err);
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedCartId(expandedCartId === id ? null : id);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredCarts = carts.filter((c) =>
    c.user_email.toLowerCase().includes(search.toLowerCase())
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
          <h2 className="text-3xl font-serif font-black tracking-tight text-indigo-900">User Shopping Carts</h2>
          <p className="text-slate-500 text-sm mt-1">
            Monitor active user shopping carts and draft items list.
            {search && <span className="ml-2 text-indigo-600 font-semibold">Filtering: "{search}"</span>}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="p-6 w-12"></th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Cart ID</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Customer Email</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Created At</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Items Count</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCarts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400 font-medium">
                    No shopping carts found.
                  </td>
                </tr>
              ) : (
                filteredCarts.map((c) => (
                  <React.Fragment key={c.id}>
                    <tr className="hover:bg-slate-50/30 transition-colors">
                      <td className="p-6 text-center">
                        <button
                          onClick={() => toggleExpand(c.id)}
                          className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                        >
                          {expandedCartId === c.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </button>
                      </td>
                      <td className="p-6 text-sm text-slate-500 font-semibold">#{c.id}</td>
                      <td className="p-6 text-sm font-bold text-slate-900">{c.user_email}</td>
                      <td className="p-6 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <span>{formatDate(c.created_at)}</span>
                        </div>
                      </td>
                      <td className="p-6 text-sm text-slate-900 font-bold text-center">
                        <span className="bg-slate-100 text-slate-800 px-3 py-1 rounded-full text-xs">
                          {c.total_items} items
                        </span>
                      </td>
                      <td className="p-6 text-right">
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                    {expandedCartId === c.id && (
                      <tr className="bg-slate-50/40">
                        <td colSpan={6} className="p-6 border-t border-slate-100">
                          <div className="pl-12 pr-6 py-4 space-y-4">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                              <ShoppingCart className="w-4 h-4 text-slate-500" />
                              Cart Contents
                            </h4>
                            {c.items.length === 0 ? (
                              <p className="text-sm text-slate-400 font-medium">This cart is currently empty.</p>
                            ) : (
                              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white max-w-2xl">
                                <table className="w-full text-left border-collapse">
                                  <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/50">
                                      <th className="p-4 text-xs font-bold text-slate-400 uppercase">Product Name</th>
                                      <th className="p-4 text-xs font-bold text-slate-400 uppercase text-center">Quantity</th>
                                      <th className="p-4 text-xs font-bold text-slate-400 uppercase text-right">Price</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {c.items.map((item) => (
                                      <tr key={item.id}>
                                        <td className="p-4 text-sm text-slate-900 font-semibold">{item.product_name}</td>
                                        <td className="p-4 text-sm text-slate-600 text-center font-bold">{item.quantity}</td>
                                        <td className="p-4 text-sm text-slate-900 font-bold text-right">₹{item.product_price}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
