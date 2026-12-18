import { ParishSettings } from '@shared/types';

type ChurchLocationSettings = Pick<
  ParishSettings,
  'parishName' | 'address' | 'cityState'
>;

export function buildChurchDirectionsUrl(
  settings: ChurchLocationSettings,
  local?: string
): string {
  const trimmedLocal = local?.trim();
  const baseLocation = `${settings.parishName}, ${settings.address}`;
  const isMainChurch =
    !trimmedLocal ||
    /matriz|bom conselho|secretaria|sal[aã]o paroquial/i.test(trimmedLocal);
  const destination = isMainChurch
    ? baseLocation
    : `${trimmedLocal}, ${settings.cityState}`;

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    destination
  )}`;
}

export function openChurchDirections(
  settings: ChurchLocationSettings,
  local?: string
): void {
  const url = buildChurchDirectionsUrl(settings, local);
  window.open(url, '_blank', 'noopener,noreferrer');
}
