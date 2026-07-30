import {
  Banknote,
  Boxes,
  CircleDollarSign,
  Eye,
  FileDown,
  PackageCheck,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  TrendingUp,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import apiClient from "../api/axiosClient";
import EmptyState from "../components/EmptyState";
import InventoryTable from "../components/InventoryTable";
import LoadingSpinner from "../components/LoadingSpinner";
import SummaryCard from "../components/SummaryCard";
import { formatCurrency } from "../utils/currency";

const zero = {
  total_investment: 0,
  total_revenue: 0,
  total_profit: 0,
  total_qty_bought: 0,
  total_qty_sold: 0,
  total_qty_remaining: 0,
};

export default function DashboardPage() {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(zero);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [ordering, setOrdering] = useState("-date");
  const [exporting, setExporting] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    const params = { search: search || undefined };
    try {
      const [recordsResponse, summaryResponse] = await Promise.all([
        apiClient.get("/records/", { params: { ...params, ordering } }),
        apiClient.get("/records/summary/", { params }),
      ]);
      setRecords(recordsResponse.data.results || recordsResponse.data);
      setSummary(summaryResponse.data);
      if (quiet) toast.success("Inventory refreshed");
    } catch {
      toast.error("Could not connect to the inventory server.");
    } finally {
      setLoading(false);
    }
  }, [search, ordering]);

  useEffect(() => {
    const timer = setTimeout(() => load(), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const remove = async (record) => {
    if (!window.confirm(`Delete "${record.product}"? This cannot be undone.`)) return;
    try {
      await apiClient.delete(`/records/${record.id}/`);
      toast.success("Record deleted");
      load();
    } catch {
      toast.error("Could not delete the record.");
    }
  };

  const exportPdf = async () => {
    setExporting(true);
    try {
      const response = await apiClient.get("/records/export-pdf/", {
        params: { search: search || undefined },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `GG_Gaming_Hub_Inventory_One_Page_${new Date()
        .toISOString()
        .slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Inventory PDF exported successfully.");
    } catch {
      toast.error("Unable to export inventory PDF.");
    } finally {
      setExporting(false);
    }
  };

  const previewPdf = () => {
    setPreviewing(true);
    const params = new URLSearchParams({ preview: "true" });
    if (search) params.set("search", search);
    const baseUrl = apiClient.defaults.baseURL.replace(/\/$/, "");
    const previewWindow = window.open(
      `${baseUrl}/records/export-pdf/?${params.toString()}`,
      "_blank",
    );
    if (!previewWindow) toast.error("Allow pop-ups to preview the inventory PDF.");
    window.setTimeout(() => setPreviewing(false), 800);
  };

  const profit = Number(summary.total_profit || 0);
  return (
    <div>
      <header className="page-header">
        <div>
          <p className="eyebrow">Inventory overview</p>
          <h1>GG Gaming Hub Inventory Tracker</h1>
          <p>Track purchases, sales and remaining gaming stock in one place.</p>
        </div>
        <div className="header-actions">
          <button className="btn secondary" onClick={previewPdf} disabled={previewing || exporting}>
            <Eye size={17} />
            {previewing ? "Preparing Preview..." : "Preview PDF"}
          </button>
          <button className="btn secondary" onClick={exportPdf} disabled={exporting || previewing}>
            <FileDown size={17} />
            {exporting ? "Generating PDF..." : "Export PDF"}
          </button>
          <Link className="btn primary" to="/records/new">
            <Plus size={18} /> Add Record
          </Link>
        </div>
      </header>
      <section className="summary-grid">
        <SummaryCard label="Total Investment" value={formatCurrency(summary.total_investment)} icon={Banknote} tone="blue" />
        <SummaryCard label="Total Revenue" value={formatCurrency(summary.total_revenue)} icon={CircleDollarSign} tone="purple" />
        <SummaryCard
          label="Total Profit"
          value={formatCurrency(summary.total_profit)}
          icon={TrendingUp}
          tone={profit > 0 ? "green" : profit < 0 ? "red" : "gray"}
          valueClass={profit > 0 ? "positive" : profit < 0 ? "negative" : ""}
        />
        <SummaryCard label="Qty Bought" value={summary.total_qty_bought} icon={PackagePlus} tone="cyan" />
        <SummaryCard label="Qty Sold" value={summary.total_qty_sold} icon={PackageCheck} tone="violet" />
        <SummaryCard label="Qty Remaining" value={summary.total_qty_remaining} icon={Boxes} tone="orange" />
      </section>
      <section className="inventory-panel">
        <div className="panel-head">
          <div>
            <h2>Inventory Records</h2>
            <p>{records.length} {records.length === 1 ? "record" : "records"} shown</p>
          </div>
          <div className="toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                aria-label="Search products"
                placeholder="Search products..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <select aria-label="Order records" value={ordering} onChange={(event) => setOrdering(event.target.value)}>
              <option value="-date">Newest date</option>
              <option value="date">Oldest date</option>
              <option value="product">Product A-Z</option>
              <option value="-profit">Highest profit</option>
            </select>
            <button className="btn secondary icon-only" title="Refresh" onClick={() => load(true)}>
              <RefreshCw size={18} />
            </button>
          </div>
        </div>
        {loading ? (
          <LoadingSpinner />
        ) : records.length ? (
          <InventoryTable records={records} onDelete={remove} />
        ) : (
          <EmptyState />
        )}
      </section>
    </div>
  );
}
