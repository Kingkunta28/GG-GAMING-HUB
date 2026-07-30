export const calculatePreview = (values) => {
  const bought = Math.max(0, Number(values.qty_bought) || 0);
  const sold = Math.max(0, Number(values.qty_sold) || 0);
  const cost = Math.max(0, Number(values.buying_price) || 0) * bought;
  const revenue = Math.max(0, Number(values.selling_price) || 0) * sold;
  return { qty_remaining: bought - sold, total_cost: cost, revenue, profit: revenue - cost };
};
