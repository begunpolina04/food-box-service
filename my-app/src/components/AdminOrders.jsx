import DeliveryPointLink from './DeliveryPointLink';
import { useEffect, useState } from 'react';
import { fetchAllOrders, cancelOrder } from '../api';
import { deliveryDayName, deliveryDays, paymentMethods, deliveryAddressText, subscriptionStatus } from '../deliveryDays';
import { price } from '../boxPresentation';
import AdminLayout from './AdminLayout';
import Chat from './Chat';
import UnreadBadge from './UnreadBadge';
import useChatUnread from '../hooks/useChatUnread';

function Overview({ orders }) {
  const active = orders.filter(order => !order.paused && !order.deliverySuspended);
  const suspended = orders.filter(order => order.deliverySuspended).length;
  const weekdays = deliveryDays.map((day, index) => ({
    day,
    count: active.filter(order => order.deliveryDay === index + 1 && !order.skipsUpcoming).length,
  }));
  const counts = new Map();
  for (const order of active) {
    const { planId, plan } = order;
    const item = counts.get(planId) ?? { title: plan?.title || 'Бокс', count: 0 };
    counts.set(planId, { ...item, count: item.count + 1 });
  }
  const popular = [...counts.values()].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'ru'));
  const max = Math.max(1, ...weekdays.map(item => item.count));

  return <section className="admin-overview" aria-labelledby="admin-overview-title">
    <h2 id="admin-overview-title">Сводка подписок</h2>
    <dl className="admin-totals">
      <div><dt>Активны</dt><dd>{active.length}</dd></div>
      <div><dt>На паузе</dt><dd>{orders.length - active.length - suspended}</dd></div>
      <div><dt>Доставка приостановлена</dt><dd>{suspended}</dd></div>
      <div><dt>Пропускают доставку</dt><dd>{active.filter(order => order.skipsUpcoming).length}</dd></div>
    </dl>
    <div className="admin-stats-grid">
      <div>
        <h3>Подписки к доставке по дням</h3>
        <ul className="admin-stat-list">{weekdays.map(({ day, count }) => <li key={day}>
          <span>{day}</span><meter min={0} max={max} value={count} aria-label={day} /><strong>{count}</strong>
        </li>)}</ul>
      </div>
      <div>
        <h3>Боксы по активным подпискам</h3>
        {popular.length ? <ol className="admin-stat-list">{popular.map(({ title, count }, index) =>
          <li key={index}><span>{title}</span><strong>{count}</strong></li>)}</ol> : <p>Пока нет активных подписок.</p>}
      </div>
    </div>
  </section>;
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [activeChatOrder, setActiveChatOrder] = useState(null);
  const token = localStorage.getItem('token');
  const unread = useChatUnread(token);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(null);
  const [feedback, setFeedback] = useState(null);

  async function handleCancel(order) {
    if (!window.confirm(`Отменить подписку №${order.id} для ${order.user?.email}? Клиент получит письмо.`)) return;
    setCancelling(order.id);
    setFeedback(null);
    try {
      await cancelOrder(order.id);
      setOrders(current => current.filter(item => item.id !== order.id));
      setActiveChatOrder(current => current === order.id ? null : current);
      setFeedback({ text: `Подписка №${order.id} отменена. Уведомление клиенту поставлено в очередь отправки.` });
    } catch (failure) {
      setFeedback({ error: true, text: failure.response?.data?.error || 'Не удалось отменить подписку.' });
    } finally {
      setCancelling(null);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    fetchAllOrders({ signal: controller.signal })
      .then(({ data }) => setOrders(data))
      .catch(() => {
        if (!controller.signal.aborted) setError('Не удалось загрузить подписки');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  return <AdminLayout title="Подписки клиентов">
    {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'store-error' : 'account-feedback'}>{feedback.text}</p>}
    {!isLoading && !error && <Overview orders={orders} />}
    {isLoading ? <p role="status">Загружаем подписки…</p> : error ? <p role="alert">{error}</p> :
      <section className="admin-orders" aria-labelledby="admin-orders-title">
        <h2 id="admin-orders-title">Все подписки <span>{orders.length}</span></h2>
        {!orders.length ? <p className="admin-empty">Подписок пока нет.</p> :
          <ul className="admin-box-list">
            {orders.map(order => {
              const chatOpen = activeChatOrder === order.id;
              const weeklyPrice = order.weeklyPrice ?? order.plan?.pricePerWeek;
              return <li key={order.id} className="admin-order">
                <div className="admin-order-head">
                  <div>
                    <h3>{order.plan?.title || 'Бокс'}</h3>
                    <p>{order.user?.email || 'Клиент не указан'}</p>
                  </div>
                  <span className="admin-status" data-state={order.deliverySuspended || order.paused || order.skipsUpcoming ? 'muted' : 'active'}>
                    {subscriptionStatus(order)}
                  </span>
                  <button className="admin-button" aria-expanded={chatOpen}
                    onClick={() => setActiveChatOrder(chatOpen ? null : order.id)}>
                    {chatOpen ? 'Закрыть чат' : 'Открыть чат'} <UnreadBadge count={unread[order.id]} />
                  </button>
                </div>
                <dl className="admin-order-details">
                  <div><dt>В неделю</dt><dd>{weeklyPrice == null ? '—' : `${price.format(weeklyPrice)} BYN`}</dd></div>
                  <div><dt>Доставка</dt><dd>{deliveryDayName(order.deliveryDay)} · {deliveryAddressText(order)}<DeliveryPointLink point={order.deliveryPoint} /></dd></div>
                  <div><dt>Оплата</dt><dd>{paymentMethods[order.paymentMethod] || 'Не выбрана'}</dd></div>
                  <div><dt>Оформлена</dt><dd>{new Date(order.createdAt).toLocaleDateString('ru-BY')}</dd></div>
                </dl>
                {!!order.selectedDishes?.length && <p className="admin-order-menu">
                  На {order.portions} чел. · {order.selectedDishes.join(' · ')}
                </p>}
                <button type="button" className="admin-button admin-danger" disabled={cancelling !== null}
                  onClick={() => handleCancel(order)}>{cancelling === order.id ? 'Отменяем…' : 'Отменить заказ'}</button>
                {chatOpen && <Chat orderId={order.id} token={token} viewerRole="admin" />}
              </li>;
            })}
          </ul>}
      </section>}
  </AdminLayout>;
}
