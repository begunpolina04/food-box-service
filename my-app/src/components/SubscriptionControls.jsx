import { useState } from 'react';
import { deliveryDays } from '../deliveryDays';
import { updateOrder } from '../api';
import DeliveryAddressFields from './DeliveryAddressFields';

export default function SubscriptionControls({ order, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [delivery, setDelivery] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function change(payload) {
    setPending(true);
    setFeedback(null);
    try {
      const { data } = await updateOrder(order.id, payload);
      onUpdate(data);
      setEditing(false);
      setFeedback({ text: 'Изменения сохранены.' });
    } catch (error) {
      setFeedback({ error: true, text: error.response?.data?.error || 'Не удалось сохранить изменения.' });
    } finally {
      setPending(false);
    }
  }

  function toggleEditor() {
    setMapOpen(false);
    if (!editing) {
      setDelivery({ address: order.deliveryAddress, unit: order.deliveryUnit, point: order.deliveryPoint });
    }
    setEditing(!editing);
  }

  function saveDelivery(event) {
    event.preventDefault();
    if (mapOpen) return;
    const fields = new FormData(event.currentTarget);
    change({
      action: 'delivery',
      deliveryDay: Number(fields.get('day')),
      deliveryAddress: delivery.address,
      deliveryUnit: delivery.unit,
      deliveryPoint: delivery.point ?? null,
    });
  }

  return <section className="subscription-controls" aria-label="Управление подпиской">
    <div className="customer-order-actions">
      <button className="btn btn-icon" disabled={pending} onClick={toggleEditor}>
        {editing ? 'Закрыть настройки' : 'Изменить доставку'}
      </button>
      <button className="btn btn-icon" disabled={pending} onClick={() => change({ action: order.paused ? 'resume' : 'pause' })}>
        {order.paused ? 'Возобновить подписку' : 'Поставить на паузу'}
      </button>
      {!order.deliverySuspended && !order.paused && Boolean(order.deliveryDay) &&
        <button className="btn btn-icon" disabled={pending} onClick={() => change({ action: order.skipsUpcoming ? 'unskip' : 'skip' })}>
          {order.skipsUpcoming ? 'Вернуть ближайшую доставку' : 'Пропустить ближайшую доставку'}
        </button>}
    </div>
    {editing && <form className="subscription-editor" onSubmit={saveDelivery}>
      <DeliveryAddressFields idPrefix={`subscription-${order.id}`} value={delivery}
        onChange={setDelivery} onBusyChange={setMapOpen} disabled={pending} clearSavedPointOnEdit />
      <label>День доставки
        <select className="plan-input" name="day" defaultValue={order.deliveryDay ?? ''} required disabled={pending}>
          <option value="" disabled>Выберите день</option>
          {deliveryDays.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
        </select>
      </label>
      <button className="btn btn-add" disabled={pending || mapOpen}>Сохранить доставку</button>
    </form>}
    {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
  </section>;
}
