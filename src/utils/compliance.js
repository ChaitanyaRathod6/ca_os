const parseDate = (dateStr) => {
  const d = new Date(dateStr + 'T00:00:00');
  return isNaN(d.getTime()) ? new Date(dateStr) : d;
};

export const getStatus = (item) => {
  if (item.status === 'filed') return 'filed';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parseDate(item.dueDate) < today ? 'overdue' : 'pending';
};

export const getDueDays = (item) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((parseDate(item.dueDate) - today) / (1000 * 60 * 60 * 24));
};