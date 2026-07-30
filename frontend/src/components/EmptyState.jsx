import { PackageOpen } from "lucide-react";
import { Link } from "react-router-dom";
export default function EmptyState() {
  return (
    <div className="empty">
      <PackageOpen size={42} />
      <h3>No inventory records yet</h3>
      <p>Add your first stock record to see it here.</p>
      <Link className="btn primary" to="/records/new">
        Add first record
      </Link>
    </div>
  );
}
