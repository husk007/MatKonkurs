// Archived history may be restored from local storage or remote data.
// Never coerce its point fields into HTML or silently replace invalid values.
export function presentHistoryScore(row) {
  try {
    const total = row?.totalPoints;
    const max = row?.maxPoints;
    const percentage = row?.percentage;
    if (![total, max, percentage].every(value => typeof value === 'number' && Number.isFinite(value)) ||
        max < 0 || percentage < 0 || percentage > 100 || total > max) {
      return 'Nieprawid\u0142owe dane punktacji';
    }
    return `${total} / ${max} pkt (${percentage.toFixed(0)}%)`;
  } catch {
    return 'Nieprawid\u0142owe dane punktacji';
  }
}
