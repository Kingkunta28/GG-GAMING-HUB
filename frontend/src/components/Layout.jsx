import { Menu } from "lucide-react";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  return <div className="app-shell">
    <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
    {menuOpen && <button className="drawer-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <main className="main-content">
      <button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu /></button>
      <Outlet />
    </main>
  </div>;
}
