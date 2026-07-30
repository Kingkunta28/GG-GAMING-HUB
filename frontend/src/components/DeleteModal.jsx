import { TriangleAlert, X } from "lucide-react";
import { useEffect } from "react";

export default function DeleteModal({ record, deleting, onCancel, onConfirm }) {
  useEffect(() => {
    const close = event => event.key === "Escape" && !deleting && onCancel();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [deleting, onCancel]);
  if (!record) return null;
  return <div className="modal-overlay" onMouseDown={event=>event.target===event.currentTarget&&!deleting&&onCancel()}>
    <section className="modal delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title">
      <button className="modal-x" aria-label="Close" disabled={deleting} onClick={onCancel}><X/></button>
      <span className="warning-icon"><TriangleAlert/></span><h2 id="delete-title">Delete Inventory Record?</h2>
      <p>You are about to delete the record for <strong>"{record.product}"</strong>.</p><p className="danger-copy">This action cannot be undone.</p>
      <footer className="modal-actions"><button className="btn secondary" disabled={deleting} onClick={onCancel}>Cancel</button><button className="btn danger" disabled={deleting} onClick={onConfirm}>{deleting?"Deleting...":"Delete Record"}</button></footer>
    </section>
  </div>;
}
