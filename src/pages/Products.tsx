import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Upload,
  FolderTree,
  Image as ImageIcon,
  ChevronDown,
  ChevronRight,
  MoreVertical,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useSearchParams } from "react-router-dom";
import { cn } from "@/src/lib/utils";
import { adminService, type AdminProduct, type CategoryItem } from "../services/adminService";

export default function Products() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<AdminProduct | null>(null);
  const [collapsedCats, setCollapsedCats] = useState<Set<string>>(new Set());

  const [searchParams] = useSearchParams();
  const search = searchParams.get("search") ?? "";

  // Form state
  const [form, setForm] = useState({
    name: "", slug: "", description: "", price: "", stock: "",
    category: "", featured: false,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [prods, cats] = await Promise.all([
          adminService.fetchProducts(),
          adminService.fetchCategories(),
        ]);
        setProducts(prods);
        setCategories(cats);
      } catch (e) {
        console.error("Failed to load products", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openCreate = () => {
    setEditProduct(null);
    setForm({ name: "", slug: "", description: "", price: "", stock: "", category: "", featured: false });
    setImageFile(null);
    setImagePreview(null);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (p: AdminProduct) => {
    setEditProduct(p);
    setForm({
      name: p.name, slug: p.slug, description: p.description,
      price: p.price.toString(), stock: p.stock.toString(),
      category: p.category.toString(), featured: p.featured,
    });
    setImageFile(null);
    setImagePreview(p.image || null);
    setFormError("");
    setModalOpen(true);
  };

  const autoSlug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("slug", form.slug);
      fd.append("description", form.description);
      fd.append("price", form.price);
      fd.append("stock", form.stock);
      fd.append("category", form.category);
      fd.append("featured", form.featured.toString());
      if (imageFile) fd.append("image", imageFile);

      if (editProduct) {
        const updated = await adminService.updateProduct(editProduct.id, fd);
        setProducts(products.map(p => p.id === editProduct.id ? updated : p));
      } else {
        const created = await adminService.createProduct(fd);
        setProducts([created, ...products]);
      }
      setModalOpen(false);
    } catch (err: any) {
      const d = err?.response?.data;
      if (d && typeof d === "object") {
        setFormError(Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join("; "));
      } else {
        setFormError("Failed to save product. Please check all fields.");
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id: number) => {
    if (!confirm("Delete this product?")) return;
    await adminService.deleteProduct(id);
    setProducts(products.filter(p => p.id !== id));
  };

  const toggleCat = (cat: string) => {
    setCollapsedCats(prev => {
      const next = new Set(prev);
      next.has(cat) ? next.delete(cat) : next.add(cat);
      return next;
    });
  };

  // Filter + group
  const filtered = useMemo(() => {
    if (!search) return products;
    const q = search.toLowerCase();
    return products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.category_name ?? "").toLowerCase().includes(q)
    );
  }, [products, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, AdminProduct[]>();
    filtered.forEach(p => {
      const cat = p.category_name || "Uncategorized";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(p);
    });
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "Uncategorized") return 1;
      if (b === "Uncategorized") return -1;
      return a.localeCompare(b);
    });
  }, [filtered]);

  const stockBadge = (stock: number) => {
    if (stock === 0) return "bg-rose-100 text-rose-600";
    if (stock <= 10) return "bg-amber-100 text-amber-700";
    return "bg-emerald-100 text-emerald-700";
  };
  const stockLabel = (stock: number) =>
    stock === 0 ? "Out of stock" : stock <= 10 ? `Low (${stock})` : `${stock} units`;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Product Inventory</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {products.length} products across {grouped.length} categories
            {search && (
              <span className="ml-2 text-indigo-600 font-semibold">· Filtering: "{search}"</span>
            )}
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/10 transition-all hover:shadow-indigo-600/20 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {grouped.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
          <FolderTree className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-700">No products found</h3>
          <p className="text-slate-400 mt-1 text-sm">
            {search ? "Try a different search term." : "Add your first product to get started."}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([catName, prods]) => {
            const isCollapsed = collapsedCats.has(catName);
            return (
              <div key={catName} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Category header row */}
                <button
                  onClick={() => toggleCat(catName)}
                  className="w-full flex items-center justify-between px-5 py-3.5 border-b border-slate-100 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <FolderTree className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span className="text-sm font-bold text-slate-800">{catName}</span>
                    <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                      {prods.length}
                    </span>
                  </div>
                  {isCollapsed ? (
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {/* Product rows */}
                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-slate-50/60 border-b border-slate-100">
                            <th className="pl-5 pr-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest w-12">Image</th>
                            <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Product</th>
                            <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden sm:table-cell">Price</th>
                            <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:table-cell">Stock</th>
                            <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden lg:table-cell">Status</th>
                            <th className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden xl:table-cell">Rating</th>
                            <th className="pr-5 pl-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {prods.map((p) => (
                            <tr key={p.id} className="group hover:bg-slate-50/40 transition-colors">
                              {/* Thumb */}
                              <td className="pl-5 pr-3 py-2.5">
                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                  {p.image ? (
                                    <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <ImageIcon className="w-4 h-4 text-slate-300" />
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* Name + badges */}
                              <td className="px-3 py-2.5 max-w-[220px]">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold text-slate-900 truncate">{p.name}</span>
                                  {p.featured && (
                                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 bg-amber-100 text-amber-600 rounded-md shrink-0">
                                      Featured
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5">ID #{p.id} · {p.slug}</p>
                              </td>

                              {/* Price */}
                              <td className="px-3 py-2.5 hidden sm:table-cell whitespace-nowrap">
                                <span className="text-sm font-bold text-slate-900">
                                  ₹{Number(p.price).toLocaleString("en-IN")}
                                </span>
                              </td>

                              {/* Stock */}
                              <td className="px-3 py-2.5 hidden md:table-cell">
                                <span className={cn("text-[11px] font-bold px-2 py-1 rounded-md", stockBadge(p.stock))}>
                                  {stockLabel(p.stock)}
                                </span>
                              </td>

                              {/* Active status */}
                              <td className="px-3 py-2.5 hidden lg:table-cell">
                                <span className={cn(
                                  "text-[11px] font-bold px-2 py-1 rounded-md",
                                  p.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                                )}>
                                  {p.stock > 0 ? "Active" : "Inactive"}
                                </span>
                              </td>

                              {/* Rating */}
                              <td className="px-3 py-2.5 hidden xl:table-cell">
                                <span className="text-sm font-semibold text-slate-700">
                                  ★ {Number(p.rating ?? 0).toFixed(1)}
                                  <span className="text-slate-400 font-normal text-xs ml-1">({p.review_count})</span>
                                </span>
                              </td>

                              {/* Actions */}
                              <td className="pr-5 pl-3 py-2.5 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    onClick={() => openEdit(p)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                    title="Edit product"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => deleteProduct(p.id)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                    title="Delete product"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Create / Edit Modal ── */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.18 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  {editProduct ? "Edit Product" : "Add New Product"}
                </h3>
                <button onClick={() => setModalOpen(false)} className="p-1.5 hover:bg-slate-100 rounded-lg">
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              {/* Modal form */}
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                {formError && (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-sm text-rose-600">{formError}</div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Product Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value, slug: editProduct ? form.slug : autoSlug(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Slug</label>
                  <input
                    required
                    value={form.slug}
                    onChange={e => setForm({ ...form, slug: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description</label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Price (₹)</label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.price}
                      onChange={e => setForm({ ...form, price: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Stock</label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={e => setForm({ ...form, stock: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Category</label>
                  <select
                    required
                    value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300"
                  >
                    <option value="">Select category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Product Image</label>
                  <div className="flex items-center gap-3">
                    {imagePreview && (
                      <img src={imagePreview} alt="" className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                    )}
                    <label className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-50 border border-slate-200 border-dashed rounded-xl text-sm cursor-pointer hover:bg-slate-100 transition-colors text-slate-600">
                      <Upload className="w-4 h-4" />
                      {imageFile ? imageFile.name : "Upload image"}
                      <input type="file" accept="image/*" onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); }
                      }} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="featured-check"
                    checked={form.featured}
                    onChange={e => setForm({ ...form, featured: e.target.checked })}
                    className="w-4 h-4 rounded accent-indigo-600"
                  />
                  <label htmlFor="featured-check" className="text-sm font-medium text-slate-700">Mark as featured product</label>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50"
                  >
                    {saving ? "Saving…" : editProduct ? "Update Product" : "Create Product"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
