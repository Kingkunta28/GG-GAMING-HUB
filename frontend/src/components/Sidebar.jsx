import { LayoutDashboard, PlusCircle } from "lucide-react";
import { NavLink } from "react-router-dom";
export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-icon">
          <img src="/gg-logo.jpg" alt="GG Gaming Hub logo" />
        </span>
        <div>
          <strong>GG Gaming Hub</strong>
          <small>Inventory Tracker</small>
        </div>
      </div>
      <nav>
        <NavLink to="/dashboard">
          <LayoutDashboard size={19} /> <span>Dashboard</span>
        </NavLink>
        <NavLink to="/records/new">
          <PlusCircle size={19} /> <span>Add Record</span>
        </NavLink>
      </nav>
      <div className="sidebar-foot">
        <span className="status-dot" /> Local database connected
      </div>
    </aside>
  );
}
