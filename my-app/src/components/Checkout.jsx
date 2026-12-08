import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createOrder, fetchProfile } from '../api';
import { deliveryDays, paymentMethods, formatDeliveryDate } from '../deliveryDays';
import { price } from '../boxPresentation';
import DeliveryAddressFields from './DeliveryAddressFields';

export default function Checkout({ plan, onClose, onComplete, portions, dishIds, weeklyPrice }) {
  const dialog = useRef(null);
  const edited = useRef(false);
  const [address, setAddress] = useState({ address: '', point: null, unit: '' });
  const [mapOpen, setMapOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [firstDelivery, setFirstDelivery] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { dialog.current.showModal(); }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchProfile({ signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted && !edited.current) {
        setAddress({ address: data.defaultDeliveryAddress, point: data.defaultDeliveryPoint, unit: data.defaultDeliveryUnit });
      }
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (mapOpen) return;
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      const { data } = await createOrder({
        planId: plan.id, portions, dishIds,
        deliveryDay: Number(fields.get('deliveryDay')),
        deliveryAddress: address.address?.trim(),
        deliveryPoint: address.point,
        deliveryUnit: address.unit,
        paymentMethod: fields.get('paymentMethod'),
      });
      setFirstDelivery(data.nextDeliveryDate);
      setSubmitted(true);
      onComplete(data);
    } catch (failure) {
      setError(failure.response?.data?.error || 'Не удалось сохранить подписку. Попробуйте ещё раз.');
    } finally {
      setPending(false);
    }
  }

  return <dialog ref={dialog} className="store-dialog checkout-dialog" aria-labelledby="checkout-title"
    onCancel={event => { event.preventDefault(); if (!pending) onClose(); }}>
    <button className="store-close" aria-label="Закрыть" onClick={onClose} disabled={pending}>×</button>
    {submitted ? <div className="checkout-success">
      <h2 id="checkout-title">Подписка успешно оформлена!</h2>
      {firstDelivery && <p><strong>Первая доставка будет {formatDeliveryDate(firstDelivery)}.</strong></p>}
      <p>Письмо с деталями подписки отправится на почту аккаунта.</p>
      <Link className="store-action" to="/account/subscriptions">Открыть мои подписки</Link>
    </div> : <>
      <h2 id="checkout-title">Оформление подписки</h2>
      <div className="checkout-summary"><strong>{plan.title}</strong><span>{price.format(weeklyPrice)} BYN в неделю</span></div>
      <form onSubmit={submit} className="checkout-form">
        <DeliveryAddressFields idPrefix="order" value={address} onChange={value => {
          edited.current = true;
          setAddress(value);
        }} onBusyChange={setMapOpen} disabled={pending} />
        <label>День доставки
          <select name="deliveryDay" defaultValue="" required disabled={pending}>
            <option value="" disabled>Выберите день недели</option>
            {deliveryDays.map((day, index) => <option key={day} value={index + 1}>{day}</option>)}
          </select>
        </label>
        <fieldset disabled={pending}>
          <legend>Оплата</legend>
          {Object.entries(paymentMethods).map(([value, name], index) => (
            <label key={value} className="payment-choice">
              <input type="radio" name="paymentMethod" value={value} defaultChecked={index === 0} />
              {name}
            </label>
          ))}
        </fieldset>
        {error && <p role="alert" className="store-error">{error}</p>}
        <button type="submit" className="store-action" disabled={pending || mapOpen}>
          {pending ? 'Сохраняем…' : 'Подтвердить подписку'}
        </button>
      </form>
    </>}
  </dialog>;
}
