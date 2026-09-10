export type DataStatus = 'loading' | 'offline-empty' | 'error' | 'empty' | 'cached' | 'ready';
export function dataStatus({
  hasData,
  error,
  pending,
  online,
}: {
  hasData: boolean;
  error: boolean;
  pending: boolean;
  online: boolean;
}): DataStatus {
  if (hasData) return !online || error ? 'cached' : 'ready';
  if (!online) return 'offline-empty';
  if (error) return 'error';
  return pending ? 'loading' : 'empty';
}
/** No confundir una consulta pendiente/fallida con un contador confirmado en cero. */
export function countLabel(count: number, hasData: boolean) {
  return hasData ? String(count) : '—';
}
