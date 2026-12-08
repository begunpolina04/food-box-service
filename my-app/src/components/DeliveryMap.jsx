import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const minsk = [53.9023, 27.5619];

export default function DeliveryMap({ point, onSelect }) {
  const container = useRef(null);
  const mapRef = useRef(null);
  const marker = useRef(null);
  const initialPoint = useRef(point);
  const [tileStatus, setTileStatus] = useState(null);

  useEffect(() => {
    const start = initialPoint.current;
    const map = L.map(container.current, {
      scrollWheelZoom: false,
      attributionControl: false,
    }).setView(start ? [start.lat, start.lng] : minsk, start ? 16 : 13);
    mapRef.current = map;
    L.control.attribution({ prefix: false }).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).on('tileload', () => setTileStatus('ready'))
      .on('tileerror', () => setTileStatus(current => current === 'ready' ? current : 'error'))
      .addTo(map);
    map.on('click', event => onSelect(event.latlng.wrap()));
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(container.current);

    return () => {
      resize.disconnect();
      map.remove();
      marker.current = null;
      mapRef.current = null;
    };
  }, [onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !point) return;
    if (marker.current) marker.current.setLatLng([point.lat, point.lng]);
    else marker.current = L.circleMarker([point.lat, point.lng], {
      radius: 9, weight: 3, color: '#fffcf4', fillColor: '#a54b23', fillOpacity: 1, interactive: false,
    }).addTo(map);
  }, [point]);

  return <>
    <div className="delivery-map" ref={container} role="region" aria-label="Карта выбора адреса" />
    {tileStatus === 'error' && <p className="checkout-note" role="status">Подложка карты не загрузилась. Адрес можно ввести вручную.</p>}
    <button type="button" className="checkout-text-button" onClick={() => {
      if (mapRef.current) onSelect(mapRef.current.getCenter().wrap());
    }}>Поставить метку в центре карты</button>
  </>;
}
