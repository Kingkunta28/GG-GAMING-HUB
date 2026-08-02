import { ArrowLeft, Boxes, CalendarDays, Calculator, Package, Save, ShoppingCart, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { calculatePreview } from "../utils/calculations";
import { formatCurrency } from "../utils/currency";

const localDate = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
export default function RecordForm({
  initial,
  onSubmit,
  submitting,
  title,
  subtitle,
}) {
  const [values, setValues] = useState(
    initial || {
      date: localDate(),
      product: "",
      category: "General",
      buying_price: "",
      qty_bought: "",
      selling_price: "",
      qty_sold: "0",
    },
  );
  const [errors, setErrors] = useState({});
  const preview = useMemo(() => calculatePreview(values), [values]);
  const quantityInvalid = Number(values.qty_sold || 0) > Number(values.qty_bought || 0);
  const isEdit = title.toLowerCase().startsWith("edit");
  const change = (e) =>
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!values.date) next.date = "Date is required.";
    if (!values.product.trim()) next.product = "Product name is required.";
    if (!values.category.trim()) next.category = "Category is required.";
    ["buying_price", "qty_bought", "selling_price", "qty_sold"].forEach((k) => {
      if (values[k] === "" || Number(values[k]) < 0)
        next[k] = "Enter a value of zero or more.";
    });
    if (Number(values.qty_sold) > Number(values.qty_bought))
      next.qty_sold = "Quantity sold cannot be greater than quantity bought.";
    setErrors(next);
    if (!Object.keys(next).length) onSubmit(values, setErrors);
  };
  return (
    <div className="form-page">
      <Link className="back-link" to="/dashboard">
        <ArrowLeft size={17} /> Back to dashboard
      </Link>
      <header className="page-header form-heading">
        <div>
          <p className="eyebrow">
            <Boxes size={15} /> Inventory records
          </p>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </header>
      <form className="record-form" onSubmit={submit}>
        <section className="form-card">
          <div className="section-title">
            <h2><Package size={18} /> Record details</h2>
            <p>Enter the purchase and sales information.</p>
          </div>
          <div className="form-grid">
            <label>
              <span className="field-label"><CalendarDays size={14} /> Date</span>
              <input
                type="date"
                name="date"
                value={values.date}
                onChange={change}
              />
              {errors.date && <small>{errors.date}</small>}
            </label>
            <label>
              <span className="field-label"><Package size={14} /> Product</span>
              <input
                placeholder="e.g. PS5 Controller"
                name="product"
                value={values.product}
                onChange={change}
              />
              {errors.product && <small>{errors.product}</small>}
            </label>
            <label>
              <span className="field-label"><Boxes size={14} /> Category</span>
              <input placeholder="e.g. Controllers" name="category" value={values.category} onChange={change} />
              {errors.category && <small>{errors.category}</small>}
            </label>
            <label>
              <span className="field-label"><Wallet size={14} /> Buying Price (TSh)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                name="buying_price"
                value={values.buying_price}
                onChange={change}
              />
              {errors.buying_price && <small>{errors.buying_price}</small>}
            </label>
            <label>
              <span className="field-label"><Package size={14} /> Quantity Bought</span>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="0"
                name="qty_bought"
                value={values.qty_bought}
                onChange={change}
              />
              {errors.qty_bought && <small>{errors.qty_bought}</small>}
            </label>
            <label>
              <span className="field-label"><Wallet size={14} /> Selling Price (TSh)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                name="selling_price"
                value={values.selling_price}
                onChange={change}
              />
              {errors.selling_price && <small>{errors.selling_price}</small>}
            </label>
            <label>
              <span className="field-label"><ShoppingCart size={14} /> Quantity Sold</span>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="0"
                name="qty_sold"
                value={values.qty_sold}
                onChange={change}
              />
              {errors.qty_sold && <small>{errors.qty_sold}</small>}
            </label>
          </div>
        </section>
        <section className="preview-card">
          <div className="section-title">
            <h2>
              <Calculator size={19} /> Live Calculation Preview
            </h2>
            <p>Final totals are recalculated and stored locally on this device.</p>
          </div>
          <div className="preview-grid">
            <div>
              <span>Qty Remaining</span>
              <strong className={preview.qty_remaining < 0 ? "negative" : ""}>
                {preview.qty_remaining}
              </strong>
            </div>
            <div>
              <span>Total Cost</span>
              <strong>{formatCurrency(preview.total_cost)}</strong>
            </div>
            <div>
              <span>Revenue</span>
              <strong>{formatCurrency(preview.revenue)}</strong>
            </div>
            <div>
              <span>Profit</span>
              <strong
                className={
                  preview.profit > 0
                    ? "positive"
                    : preview.profit < 0
                      ? "negative"
                      : ""
                }
              >
                {formatCurrency(preview.profit)}
              </strong>
            </div>
          </div>
          {quantityInvalid && <div className="form-warning">Quantity sold cannot be greater than quantity bought.</div>}
        </section>
        <div className="form-actions">
          <Link className="btn secondary" to="/dashboard">
            Cancel
          </Link>
          <button className="btn primary" disabled={submitting || quantityInvalid}>
            <Save size={17} />
            {submitting ? (isEdit ? "Updating..." : "Saving...") : (isEdit ? "Update Record" : "Save Record")}
          </button>
        </div>
      </form>
    </div>
  );
}
