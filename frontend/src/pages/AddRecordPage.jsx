import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import apiClient from "../api/axiosClient";
import RecordForm from "../components/RecordForm";

const serverErrors = (data) =>
  Object.fromEntries(
    Object.entries(data || {}).map(([k, v]) => [
      k,
      Array.isArray(v) ? v[0] : String(v),
    ]),
  );
export default function AddRecordPage() {
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const save = async (values, setErrors) => {
    setSaving(true);
    try {
      await apiClient.post("/records/", values);
      toast.success("Record added successfully.");
      navigate("/dashboard");
    } catch (e) {
      setErrors(serverErrors(e.response?.data));
      toast.error("Please correct the highlighted fields.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <RecordForm
      title="Add Inventory Record"
      subtitle="Record a new gaming product purchase and its sales."
      onSubmit={save}
      submitting={saving}
    />
  );
}
