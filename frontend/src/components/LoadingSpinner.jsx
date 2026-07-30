export default function LoadingSpinner({ label = "Loading records..." }) {
  return (
    <div className="loading">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}
