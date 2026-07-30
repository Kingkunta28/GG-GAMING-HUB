import { PackageOpen } from "lucide-react";
import { Link } from "react-router-dom";

export default function EmptyState({ searching = false, onClear }) {
  return <div className="empty">
    <span className="empty-icon"><PackageOpen size={34}/></span>
    <h3>{searching ? "No matching products found" : "No inventory records yet"}</h3>
    <p>{searching ? "Try another product name or clear your search." : "Add your first product record to start tracking investment, revenue and profit."}</p>
    {searching ? <button className="btn secondary" onClick={onClear}>Clear Search</button> : <Link className="btn primary" to="/records/new">Add First Record</Link>}
  </div>;
}
