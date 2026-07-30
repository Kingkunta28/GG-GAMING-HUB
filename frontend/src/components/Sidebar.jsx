import { Database, LayoutDashboard, PlusCircle, X } from "lucide-react";
import { NavLink } from "react-router-dom";

export default function Sidebar({ open = false, onClose }) {
  return <aside className={`sidebar ${open ? "open" : ""}`}>
    <button className="drawer-close" aria-label="Close navigation" onClick={onClose}><X /></button>
    <div className="brand">
      <span className="brand-icon"><img src="/gg-logo.jpg" alt="GG Gaming Hub logo" /></span>
      <div><strong>GG Gaming Hub</strong><small>Inventory Tracker</small></div>
    </div>
    <nav>
      <NavLink to="/dashboard" onClick={onClose}><LayoutDashboard size={19}/><span>Dashboard</span></NavLink>
      <NavLink to="/records/new" onClick={onClose}><PlusCircle size={19}/><span>Add Record</span></NavLink>
    </nav>
    <div className="sidebar-foot"><Database size={17}/><div><strong>Local Inventory System</strong><span>SQLite Storage</span></div></div>
  </aside>;
}
