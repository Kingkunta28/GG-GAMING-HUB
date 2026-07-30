export const formatCurrency = (value) =>
  `TSh ${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Number(value || 0))}`;
