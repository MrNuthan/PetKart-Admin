import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Printer,
  BookOpen,
  Calendar,
  ChevronDown,
  TrendingUp,
  ShoppingBag,
  Package,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { adminService, type AdminOrder } from "../services/adminService";

// ─── Filter types ─────────────────────────────────────────
type RangeKey = "all" | "today" | "7d" | "30d" | "custom";
const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "all", label: "All Time" },
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "custom", label: "Custom Range" },
];

// ─── Helpers ──────────────────────────────────────────────
const fmt = (n: number) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

function filterByRange(
  orders: AdminOrder[],
  range: RangeKey,
  from: string,
  to: string
): AdminOrder[] {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  return orders.filter((o) => {
    const d = o.created_at.slice(0, 10);
    if (range === "today") return d === todayStr;
    if (range === "7d") {
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - 6);
      return d >= cutoff.toISOString().slice(0, 10);
    }
    if (range === "30d") {
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - 29);
      return d >= cutoff.toISOString().slice(0, 10);
    }
    if (range === "custom" && from && to) return d >= from && d <= to;
    return true;
  });
}

// ─── Status badge colour ──────────────────────────────────
const statusColor: Record<string, string> = {
  Placed: "bg-blue-100 text-blue-700",
  Packed: "bg-indigo-100 text-indigo-700",
  Shipped: "bg-amber-100 text-amber-700",
  "Out for Delivery": "bg-orange-100 text-orange-700",
  Delivered: "bg-emerald-100 text-emerald-700",
  Cancelled: "bg-rose-100 text-rose-700",
};

// ─── Component ────────────────────────────────────────────
export default function Ledger() {
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangeKey>("30d");
  const [rangeOpen, setRangeOpen] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [exporting, setExporting] = useState<"pdf" | "excel" | null>(null);

  useEffect(() => {
    adminService
      .fetchOrders()
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => filterByRange(orders, range, fromDate, toDate).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    ),
    [orders, range, fromDate, toDate]
  );

  const totalRevenue = filtered
    .filter((o) => o.status !== "Cancelled")
    .reduce((s, o) => s + Number(o.total_amount), 0);
  const totalQty = filtered.reduce(
    (s, o) => s + o.items.reduce((q, i) => q + i.quantity, 0),
    0
  );

  const currentLabel = RANGE_OPTIONS.find((r) => r.key === range)?.label ?? "All Time";

  // ── PDF export ────────────────────────────────────────
  const downloadPDF = async () => {
    setExporting("pdf");
    try {
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");
      const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

      // Header
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("PetKart — Finance Ledger", 40, 40);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(`Period: ${currentLabel}`, 40, 58);
      doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, 40, 72);
      doc.text(`Total Orders: ${filtered.length}   Total Revenue: ${fmt(totalRevenue)}`, 40, 86);

      autoTable(doc, {
        startY: 105,
        head: [["Date", "Order ID", "Customer", "Products", "Qty", "Amount", "Payment", "Status"]],
        body: filtered.map((o) => [
          fmtDate(o.created_at),
          `#${o.id}`,
          o.customer_name,
          o.items.map((i) => i.product_name).join(", "),
          o.items.reduce((s, i) => s + i.quantity, 0),
          fmt(Number(o.total_amount)),
          o.payment_method || "—",
          o.status,
        ]),
        styles: { fontSize: 8, cellPadding: 6 },
        headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: "bold", fontSize: 8 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: { 3: { cellWidth: 140 } },
      });

      doc.save(`petkart-ledger-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (e) {
      console.error("PDF export failed", e);
    } finally {
      setExporting(null);
    }
  };

  // ── Excel export ──────────────────────────────────────
  const downloadExcel = async () => {
    setExporting("excel");
    try {
      const XLSX = await import("xlsx");
      const rows = filtered.map((o) => ({
        Date: fmtDate(o.created_at),
        "Order ID": `#${o.id}`,
        Customer: o.customer_name,
        Products: o.items.map((i) => i.product_name).join(", "),
        Quantity: o.items.reduce((s, i) => s + i.quantity, 0),
        "Total Amount (₹)": Number(o.total_amount),
        "Payment Method": o.payment_method || "—",
        Status: o.status,
        City: o.city,
        State: o.state,
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      ws["!cols"] = [
        { wch: 14 }, { wch: 10 }, { wch: 22 }, { wch: 40 },
        { wch: 8 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 14 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Ledger");
      XLSX.writeFile(wb, `petkart-ledger-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (e) {
      console.error("Excel export failed", e);
    } finally {
      setExporting(null);
    }
  };

  // ── Print ─────────────────────────────────────────────
  const handlePrint = () => window.print();

  // ─── Render ───────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      {/* Print-only styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white; }
          .print-area { box-shadow: none !important; border: none !important; }
        }
      `}</style>

      <div className="space-y-6" ref={printRef}>
        {/* ── Page Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-3xl font-serif font-black tracking-tight text-indigo-900 flex items-center gap-3">
                <BookOpen className="w-7 h-7 text-indigo-600" />
                Finance Ledger
              </h2>
              <p className="text-slate-500 text-sm mt-0.5">
                Complete revenue and transaction records for PetKart.
              </p>
            </div>
          </div>

          {/* Export buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-semibold transition-all"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              onClick={downloadExcel}
              disabled={exporting === "excel"}
              className="flex items-center gap-2 px-4 py-2.5 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-sm font-semibold transition-all disabled:opacity-60"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {exporting === "excel" ? "Exporting…" : "Export Excel"}
            </button>
            <button
              onClick={downloadPDF}
              disabled={exporting === "pdf"}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {exporting === "pdf" ? "Generating…" : "Download PDF"}
            </button>
          </div>
        </div>

        {/* ── Filters ── */}
        <div className="flex items-center gap-3 flex-wrap no-print">
          {/* Period picker */}
          <div className="relative">
            <button
              onClick={() => setRangeOpen((v) => !v)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:border-indigo-300 rounded-xl text-sm font-semibold text-slate-700 transition-colors shadow-sm"
            >
              <Calendar className="w-4 h-4 text-slate-400" />
              {currentLabel}
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${rangeOpen ? "rotate-180" : ""}`} />
            </button>
            {rangeOpen && (
              <div className="absolute top-full mt-2 w-44 bg-white border border-slate-100 rounded-2xl shadow-xl z-20 py-1">
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => { setRange(opt.key); setRangeOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                      range === opt.key
                        ? "bg-indigo-50 text-indigo-700 font-bold"
                        : "text-slate-700 hover:bg-slate-50 font-medium"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Custom date range */}
          {range === "custom" && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <span className="text-slate-400 text-sm font-medium">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}
        </div>

        {/* ── Summary Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Total Orders", value: filtered.length.toString(), icon: ShoppingBag, color: "text-indigo-600 bg-indigo-50" },
            { label: "Total Revenue", value: fmt(totalRevenue), icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
            { label: "Total Items Sold", value: totalQty.toLocaleString(), icon: Package, color: "text-violet-600 bg-violet-50" },
          ].map((card) => (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-sm print-area">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.color.split(" ")[1]}`}>
                <card.icon className={`w-5 h-5 ${card.color.split(" ")[0]}`} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{card.label}</p>
                <p className="text-xl font-black text-slate-900 tracking-tight">{card.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Ledger Table ── */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden print-area">
          {/* Print header */}
          <div className="hidden print:block px-8 pt-6 pb-4 border-b border-slate-100">
            <h1 className="text-2xl font-black text-slate-900">PetKart — Finance Ledger</h1>
            <p className="text-sm text-slate-500 mt-1">Period: {currentLabel} · Generated: {new Date().toLocaleString("en-IN")}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70">
                  {["Date", "Order ID", "Customer", "Products", "Qty", "Total Amount", "Payment", "Status"].map((h) => (
                    <th key={h} className="px-5 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <BookOpen className="w-10 h-10 text-slate-200" />
                        <p className="text-sm font-semibold text-slate-400">No transactions found for this period.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((order) => {
                    const qty = order.items.reduce((s, i) => s + i.quantity, 0);
                    const products = order.items.map((i) => i.product_name).join(", ");
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap text-slate-600 font-medium">
                          {fmtDate(order.created_at)}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg text-xs">
                            #{order.id}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-800 max-w-[160px] truncate">
                          {order.customer_name}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 max-w-[200px]">
                          <span className="truncate block" title={products}>{products || "—"}</span>
                        </td>
                        <td className="px-5 py-3.5 text-center font-bold text-slate-800">{qty}</td>
                        <td className="px-5 py-3.5 font-black text-slate-900 whitespace-nowrap">
                          {fmt(Number(order.total_amount))}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap capitalize">
                          {order.payment_method || "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${statusColor[order.status] ?? "bg-slate-100 text-slate-600"}`}>
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filtered.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50/50">
                    <td colSpan={4} className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Total ({filtered.length} orders)
                    </td>
                    <td className="px-5 py-4 text-center font-black text-slate-900">{totalQty}</td>
                    <td className="px-5 py-4 font-black text-indigo-700 whitespace-nowrap text-sm">{fmt(totalRevenue)}</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
