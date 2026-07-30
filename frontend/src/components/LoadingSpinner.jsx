export default function LoadingSpinner({ label = "Loading inventory..." }) {
  return <div className="skeleton-wrap" aria-label={label}>
    <span className="sr-only">{label}</span>
    <div className="skeleton-toolbar skeleton"/>
    {[1,2,3,4,5].map(row=><div className="skeleton-row" key={row}><i className="skeleton"/><i className="skeleton"/><i className="skeleton"/><i className="skeleton"/></div>)}
  </div>;
}
