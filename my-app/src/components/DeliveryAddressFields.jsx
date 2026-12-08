import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { lookupDeliveryAddress } from '../api';
import './Checkout.css';

const DeliveryMap = lazy(() => import('./DeliveryMap'));

export default function DeliveryAddressFields({ value, onChange, onBusyChange, addressLabel = 'Адрес доставки',
  addressRequired = true, disabled = false, clearSavedPointOnEdit = false, idPrefix }) {
  const request = useRef(null);
  const input = useRef(null);
  const chosenPoint = useRef(null);
  const [draftPoint, setDraftPoint] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [notice, setNotice] = useState('');
  const [incompleteAddress, setIncompleteAddress] = useState(null);
  const address = value.address ?? '';

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    const trimmed = address.trim();
    const message = trimmed && trimmed === incompleteAddress ? 'Допишите номер дома.' :
      trimmed && (trimmed.length < 8 || !/\p{L}/u.test(trimmed)) ? 'Укажите адрес текстом, от 8 до 240 символов.' :
      addressRequired && !trimmed ? 'Укажите адрес доставки.' : '';
    input.current?.setCustomValidity(message);
  }, [address, incompleteAddress, addressRequired]);

  function toggleMap() {
    if (!mapOpen) {
      setDraftPoint(value.point);
      setNotice('');
    }
    setMapOpen(!mapOpen);
    onBusyChange?.(!mapOpen);
  }

  async function useMapPoint() {
    if (!draftPoint || lookingUp) return;
    const point = { lat: draftPoint.lat, lng: draftPoint.lng };
    const controller = new AbortController();
    request.current = controller;
    setLookingUp(true);
    setNotice('');
    let resolved = null;
    let needsHouseNumber = false;
    try {
      const { data } = await lookupDeliveryAddress(point, { signal: controller.signal });
      resolved = data.address;
      needsHouseNumber = data.needsHouseNumber;
    } catch (failure) {
      if (controller.signal.aborted) return;
      if (failure.response?.status === 429) {
        setNotice(failure.response.data.error);
        setLookingUp(false);
        return;
      }
    }
    if (controller.signal.aborted) return;

    chosenPoint.current = point;
    onChange({ ...value, address: resolved ?? '', point });
    setIncompleteAddress(needsHouseNumber ? resolved : null);
    setNotice(needsHouseNumber ? 'Улица найдена. Допишите номер дома.' :
      resolved ? 'Адрес подставлен. Проверьте номер дома.' : 'Точка сохранена. Укажите адрес вручную.');
    setMapOpen(false);
    setLookingUp(false);
    onBusyChange?.(false);
    input.current?.focus();
  }

  return <>
    <div className="checkout-address">
      <label htmlFor={`${idPrefix}-address`}>{addressLabel}</label>
      <input ref={input} id={`${idPrefix}-address`} autoComplete="address-line1" name="deliveryAddress"
        required={addressRequired} maxLength={240} value={address} readOnly={disabled || lookingUp}
        aria-describedby={notice ? `${idPrefix}-map-notice` : undefined}
        onChange={event => {
          const next = event.target.value;
          const keepsPoint = next.trim() && (!clearSavedPointOnEdit || value.point === chosenPoint.current ||
            next.trim() === address.trim());
          onChange({ ...value, address: next, point: keepsPoint ? value.point : null });
        }} placeholder="Город, улица, дом" />
      <div className="checkout-map-actions">
        <button type="button" className="checkout-map-toggle" aria-expanded={mapOpen}
          disabled={disabled || lookingUp} onClick={toggleMap}>
          {mapOpen ? 'Свернуть карту' : value.point ? 'Изменить точку на карте' : 'Выбрать на карте'}
        </button>
        {value.point && !mapOpen && <button type="button" className="checkout-text-button"
          disabled={disabled} onClick={() => {
            onChange({ ...value, point: null });
            setNotice('');
          }}>Убрать метку</button>}
      </div>
      {mapOpen && <section className="checkout-map-panel" aria-label="Выбор адреса на карте">
        <p className="checkout-note">Нажмите на нужный дом, затем подтвердите точку. Карта открывается на Минске.</p>
        <Suspense fallback={<p role="status">Загружаем карту…</p>}>
          <DeliveryMap point={draftPoint} onSelect={setDraftPoint} />
        </Suspense>
        <button type="button" className="store-action" onClick={useMapPoint} disabled={!draftPoint || lookingUp || disabled}>
          {lookingUp ? 'Ищем адрес…' : 'Выбрать эту точку'}
        </button>
      </section>}
      {notice && <p id={`${idPrefix}-map-notice`} className="checkout-note checkout-location-note" role="status">{notice}</p>}
    </div>
    <label>Квартира или офис
      <input name="deliveryUnit" autoComplete="address-line2" maxLength={40} readOnly={disabled || lookingUp}
        value={value.unit ?? ''} onChange={event => onChange({ ...value, unit: event.target.value })} placeholder="Необязательно" />
    </label>
  </>;
}
