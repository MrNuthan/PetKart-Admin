import React, { useEffect, useState } from "react";
import { Trash2, Edit, Plus, Search, ShieldAlert, Users } from "lucide-react";
import { motion } from "motion/react";
import { adminService, type AdminGroup } from "../services/adminService";

export default function Groups() {
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<AdminGroup | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const loadGroups = () => {
    setLoading(true);
    adminService
      .fetchGroups()
      .then(setGroups)
      .catch((err) => console.error("Failed to load groups", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this authorization group? User permissions associated with it will be revoked.")) return;
    try {
      await adminService.deleteGroup(id);
      setGroups(groups.filter((g) => g.id !== id));
    } catch (err) {
      console.error("Failed to delete group", err);
    }
  };

  const handleOpenCreate = () => {
    setEditingGroup(null);
    setName("");
    setError("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (group: AdminGroup) => {
    setEditingGroup(group);
    setName(group.name);
    setError("");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Group name is required");
      return;
    }
    setError("");

    try {
      if (editingGroup) {
        const updated = await adminService.updateGroup(editingGroup.id, { name });
        setGroups(groups.map((g) => (g.id === editingGroup.id ? updated : g)));
      } else {
        const created = await adminService.createGroup({ name });
        setGroups([created, ...groups]);
      }
      setIsModalOpen(false);
    } catch (err) {
      setError("Operation failed. Group name might be duplicate.");
      console.error(err);
    }
  };

  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(search.toLowerCase())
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
          <h2 className="text-3xl font-serif font-black tracking-tight text-indigo-900">User Groups & Roles</h2>
          <p className="text-slate-500 text-sm mt-1">Manage user authorization groups and system-level access roles.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search groups..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/10 transition-all hover:shadow-indigo-600/20 active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Group
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">ID</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Group Name</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Assigned Users</th>
                <th className="p-6 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredGroups.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-12 text-center text-slate-400 font-medium">
                    No authorization groups found.
                  </td>
                </tr>
              ) : (
                filteredGroups.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="p-6 text-sm text-slate-500 font-semibold">#{g.id}</td>
                    <td className="p-6 text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{g.name}</span>
                    </td>
                    <td className="p-6 text-sm text-slate-900 font-bold text-center">
                      <div className="flex items-center justify-center gap-2 text-slate-700 bg-slate-100 px-3 py-1 rounded-full text-xs w-fit mx-auto font-medium">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span>{g.user_count} members</span>
                      </div>
                    </td>
                    <td className="p-6 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleOpenEdit(g)}
                          className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(g.id)}
                          className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl border border-slate-100"
          >
            <h3 className="text-xl font-serif font-black text-indigo-900 mb-6">
              {editingGroup ? "Edit Group Name" : "Add New Role Group"}
            </h3>

            {error && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  Group Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Content Moderators"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 px-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex justify-end gap-3 mt-8">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-3 text-slate-500 hover:bg-slate-100 rounded-xl text-sm font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-all cursor-pointer"
                >
                  Save Group
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
