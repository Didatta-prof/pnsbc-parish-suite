const parseDate = (dateStr) => {
  if (!dateStr) return new Date();
  const brMatch = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return brMatch;
}
console.log(parseDate(["2023-01-01"]));
