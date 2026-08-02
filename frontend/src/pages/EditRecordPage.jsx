import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { getRecord, updateRecord } from "../services/inventoryDb";
import LoadingSpinner from "../components/LoadingSpinner";
import RecordForm from "../components/RecordForm";

const keys = [
  "date",
  "product",
  "category",
  "buying_price",
  "qty_bought",
  "selling_price",
  "qty_sold",
];
export default function EditRecordPage() {
  const { id } = useParams(),
    navigate = useNavigate();
  const [record, setRecord] = useState(),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    getRecord(id)
      .then((record) => {
        if (!record) throw new Error("Record not found");
        setRecord(Object.fromEntries(keys.map((k) => [k, String(record[k] ?? "")])));
      })
      .catch(() => {
        toast.error("Record not found");
        navigate("/dashboard");
      });
  }, [id, navigate]);
  const save = async (values, setErrors) => {
    setSaving(true);
    try {
      await updateRecord(id, values);
      toast.success("Record updated successfully.");
      navigate("/dashboard");
    } catch (e) {
      const d = e.response?.data || {};
      setErrors(
        Object.fromEntries(
          Object.entries(d).map(([k, v]) => [
            k,
            Array.isArray(v) ? v[0] : String(v),
          ]),
        ),
      );
      toast.error("Please correct the highlighted fields.");
    } finally {
      setSaving(false);
    }
  };
  if (!record) return <LoadingSpinner label="Loading record..." />;
  return (
    <RecordForm
      initial={record}
      title="Edit Inventory Record"
      subtitle="Update the product details and sales quantities."
      onSubmit={save}
      submitting={saving}
    />
  );
}
