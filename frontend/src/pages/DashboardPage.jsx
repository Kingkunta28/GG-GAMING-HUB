import {
  Activity, Boxes, CalendarDays, Eye, FileDown, PackagePlus, Plus,
  RefreshCw, Search, ShoppingCart, TrendingUp, Wallet, X, Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import apiClient from "../api/axiosClient";
import DeleteModal from "../components/DeleteModal";
import EmptyState from "../components/EmptyState";
import InventoryTable from "../components/InventoryTable";
import LoadingSpinner from "../components/LoadingSpinner";
import RecordModal from "../components/RecordModal";
import SummaryCard from "../components/SummaryCard";
import { formatCurrency } from "../utils/currency";

const zero={total_investment:0,total_revenue:0,total_profit:0,total_qty_bought:0,total_qty_sold:0,total_qty_remaining:0};
const currentDate=()=>new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric"}).format(new Date());

export default function DashboardPage(){
  const [records,setRecords]=useState([]),[summary,setSummary]=useState(zero),[loading,setLoading]=useState(true);
  const [search,setSearch]=useState(""),[ordering,setOrdering]=useState("-date");
  const [exporting,setExporting]=useState(false),[previewing,setPreviewing]=useState(false);
  const [viewRecord,setViewRecord]=useState(null),[deleteRecord,setDeleteRecord]=useState(null),[deleting,setDeleting]=useState(false);
  const [updatedAt,setUpdatedAt]=useState(new Date());

  const load=useCallback(async(quiet=false)=>{
    if(!quiet)setLoading(true);
    const params={search:search||undefined};
    try{
      const [recordResponse,summaryResponse]=await Promise.all([
        apiClient.get("/records/",{params:{...params,ordering}}),
        apiClient.get("/records/summary/",{params}),
      ]);
      setRecords(recordResponse.data.results||recordResponse.data);setSummary(summaryResponse.data);setUpdatedAt(new Date());
      if(quiet)toast.success("Inventory refreshed.");
    }catch{toast.error("Unable to connect to the server.");}finally{setLoading(false);}
  },[search,ordering]);
  useEffect(()=>{const timer=setTimeout(()=>load(),search?300:0);return()=>clearTimeout(timer)},[load,search]);

  const confirmDelete=async()=>{
    setDeleting(true);
    try{await apiClient.delete(`/records/${deleteRecord.id}/`);toast.success("Record deleted successfully.");setDeleteRecord(null);load();}
    catch{toast.error("Unable to delete the record.");}finally{setDeleting(false);}
  };
  const exportPdf=async()=>{
    setExporting(true);
    try{
      const response=await apiClient.get("/records/export-pdf/",{params:{search:search||undefined},responseType:"blob"});
      const url=URL.createObjectURL(new Blob([response.data],{type:"application/pdf"}));const link=document.createElement("a");
      link.href=url;link.download=`GG_Gaming_Hub_Inventory_One_Page_${new Date().toISOString().slice(0,10)}.pdf`;
      document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);toast.success("PDF exported successfully.");
    }catch{toast.error("Unable to export inventory PDF.");}finally{setExporting(false);}
  };
  const previewPdf=()=>{
    setPreviewing(true);const params=new URLSearchParams({preview:"true"});if(search)params.set("search",search);
    const popup=window.open(`${apiClient.defaults.baseURL.replace(/\/$/,"")}/records/export-pdf/?${params}`,"_blank");
    if(!popup)toast.error("Allow pop-ups to preview the inventory PDF.");setTimeout(()=>setPreviewing(false),800);
  };
  const lowStock=useMemo(()=>records.filter(record=>Number(record.qty_remaining)<=5).length,[records]);
  const profit=Number(summary.total_profit||0);
  const topActions=<>
    <button className="btn secondary compact" onClick={()=>load(true)}><RefreshCw size={16}/><span>Refresh</span></button>
    <button className="btn secondary compact" onClick={previewPdf} disabled={previewing||exporting}><Eye size={16}/><span>{previewing?"Preparing Preview...":"Preview PDF"}</span></button>
    <button className="btn export compact" onClick={exportPdf} disabled={exporting||previewing}><FileDown size={16}/><span>{exporting?"Generating PDF...":"Export PDF"}</span></button>
    <Link className="btn primary compact" to="/records/new"><Plus size={17}/><span>Add Record</span></Link>
  </>;

  return <div className="dashboard">
    <header className="top-header"><div><p className="eyebrow"><Zap size={14}/>Command center</p><h1>Inventory Dashboard</h1><p>Track purchases, sales, stock and profit</p></div><div className="top-actions"><span className="current-date"><CalendarDays size={16}/>{currentDate()}</span>{topActions}</div></header>
    <section className={`summary-grid ${loading?"is-loading":""}`}>
      <SummaryCard label="Total Investment" value={formatCurrency(summary.total_investment)} icon={Wallet} tone="blue" hint="Capital invested"/>
      <SummaryCard label="Total Revenue" value={formatCurrency(summary.total_revenue)} icon={ShoppingCart} tone="cyan" hint="Sales generated"/>
      <SummaryCard label="Total Profit" value={formatCurrency(summary.total_profit)} icon={TrendingUp} tone={profit>0?"green":profit<0?"red":"gray"} valueClass={profit>0?"positive":profit<0?"negative":""} hint="Net performance"/>
      <SummaryCard label="Qty Bought" value={summary.total_qty_bought} icon={PackagePlus} tone="purple" hint="Units acquired"/>
      <SummaryCard label="Qty Sold" value={summary.total_qty_sold} icon={ShoppingCart} tone="orange" hint="Units sold"/>
      <SummaryCard label="Qty Remaining" value={summary.total_qty_remaining} icon={Boxes} tone="blue" hint="Current stock"/>
    </section>
    <section className="status-strip"><div><Activity size={16}/><strong>Inventory Status</strong></div><span>{records.length} records available</span><span className={lowStock?"warning-text":""}>{lowStock} low-stock records</span><span>Last updated: {updatedAt.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span></section>
    <section className="inventory-panel">
      <div className="panel-title"><div><h2>Inventory Records</h2><p>All saved inventory entries</p></div><span className="count-badge">{records.length} Records</span></div>
      <div className="toolbar"><div className="search-box"><Search size={18}/><input aria-label="Search product" placeholder="Search product..." value={search} onChange={event=>setSearch(event.target.value)}/>{search&&<button aria-label="Clear search" onClick={()=>setSearch("")}><X size={16}/></button>}</div>
        <select aria-label="Order records" value={ordering} onChange={event=>setOrdering(event.target.value)}><option value="-date">Newest date</option><option value="date">Oldest date</option><option value="product">Product A-Z</option><option value="-profit">Highest profit</option></select>
        <span className="result-label">Showing {records.length} inventory records</span><div className="toolbar-actions">
          <button className="btn secondary compact" onClick={previewPdf} disabled={previewing||exporting}><Eye size={16}/><span>{previewing?"Preparing Preview...":"Preview PDF"}</span></button>
          <button className="btn export compact" onClick={exportPdf} disabled={exporting||previewing}><FileDown size={16}/><span>{exporting?"Generating PDF...":"Export PDF"}</span></button>
          <Link className="btn primary compact" to="/records/new"><Plus size={17}/><span>Add Record</span></Link>
        </div>
      </div>
      {loading?<LoadingSpinner/>:records.length?<InventoryTable records={records} onView={setViewRecord} onDelete={setDeleteRecord}/>:<EmptyState searching={Boolean(search)} onClear={()=>setSearch("")}/>}
    </section>
    <RecordModal record={viewRecord} onClose={()=>setViewRecord(null)}/>
    <DeleteModal record={deleteRecord} deleting={deleting} onCancel={()=>setDeleteRecord(null)} onConfirm={confirmDelete}/>
  </div>;
}
