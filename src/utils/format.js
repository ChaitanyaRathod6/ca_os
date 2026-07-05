export function formatIndianCurrency(n) {
  return `\u20B9${(n || 0).toLocaleString('en-IN')}`;
}

export function formatIndianNumber(n) {
  return (n || 0).toLocaleString('en-IN');
}
