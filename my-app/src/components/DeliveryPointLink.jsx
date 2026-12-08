export default function DeliveryPointLink({ point }) {
  if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) return null;

  const url = new URL('https://www.openstreetmap.org/');
  url.searchParams.set('mlat', point.lat);
  url.searchParams.set('mlon', point.lng);
  url.hash = `map=17/${point.lat}/${point.lng}`;
  return <a className="delivery-point-link" href={url.href} target="_blank" rel="noopener noreferrer">Точка на карте</a>;
}
