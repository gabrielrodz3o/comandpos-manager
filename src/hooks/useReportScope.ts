import { useMemo } from 'react';
import { useBusinessStore } from '@store/useBusinessStore';
import { useFiltersStore } from '@store/useFiltersStore';
import { filterActiveLocations } from '@/types/business';

/**
 * Alcance actual para reportes que necesitan fechas SIN hora y la lista de
 * sucursales explícita (zod estricto en el backend). Complementa a
 * useReportBody, que puede llevar 'YYYY-MM-DD HH:mm:ss'.
 */
export const useReportScope = () => {
  const buId = useBusinessStore((s) => s.activeBusinessUnitId);
  const selectedLocationId = useBusinessStore((s) => s.selectedLocationId);
  const activeBu = useBusinessStore((s) => s.activeBusinessUnit);
  const startDate = useFiltersStore((s) => s.startDate);
  const endDate = useFiltersStore((s) => s.endDate);

  return useMemo(() => {
    const active = filterActiveLocations(activeBu?.locations ?? []).map((l) => l.id);
    const locationIds = selectedLocationId ? [selectedLocationId] : active;
    return { buId, selectedLocationId, locationIds, startDate, endDate, locationCount: active.length };
  }, [buId, selectedLocationId, activeBu, startDate, endDate]);
};
