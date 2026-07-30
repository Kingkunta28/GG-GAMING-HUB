export const formatCurrency = (value) =>
  new Intl.NumberFormat("en-TZ", {
    style: "currency", currency: "TZS", maximumFractionDigits: 0,
  }).format(Number(value || 0)).replace("TZS", "TSh");
