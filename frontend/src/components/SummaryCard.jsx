export default function SummaryCard({
  label,
  value,
  icon: Icon,
  tone = "blue",
  valueClass = "",
}) {
  return (
    <article className={`summary-card ${tone}`}>
      <div className="summary-icon">
        <Icon size={21} />
      </div>
      <div>
        <span>{label}</span>
        <strong className={valueClass}>{value}</strong>
      </div>
    </article>
  );
}
