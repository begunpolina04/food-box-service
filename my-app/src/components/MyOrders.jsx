import DeliveryPointLink from './DeliveryPointLink';
import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { cancelOrder } from '../api';
import { price } from '../boxPresentation';
import { deliveryDayName, paymentMethods, deliveryAddressText, subscriptionStatus, formatDeliveryDate } from '../deliveryDays';
import { AccountStatus } from './CustomerAccount';
import SubscriptionControls from './SubscriptionControls';
import UnreadBadge from './UnreadBadge';

export default function MyOrders() {
  const { subscriptions, unread } = useOutletContext();
  const [cancelling, setCancelling] = useState(null);
  const [feedback, setFeedback] = useState(null);

  async function handleCancelOrder(order) {
    if (!window.confirm('Отменить эту подписку?')) return;
    setCancelling(order.id);
    setFeedback(null);
    try {
      await cancelOrder(order.id);
      subscriptions.setData(current => current.filter(item => item.id !== order.id));
      setFeedback({ text: 'Подписка отменена.' });
    } catch (error) {
      setFeedback({ error: true, text: error.response?.data?.error || 'Не удалось отменить подписку.' });
    } finally {
      setCancelling(null);
    }
  }

  return <section aria-labelledby="account-subscriptions">
    <h2 className="account-heading" id="account-subscriptions">Ваши подписки</h2>
    <AccountStatus resource={subscriptions} loading="Загружаем подписки…" failure="Не удалось загрузить подписки." />
    {feedback && <p className={feedback.error ? 'store-error' : 'account-feedback'}
      role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    {subscriptions.status === 'ready' && (
      subscriptions.data.length === 0 ? <div className="account-panel">
        <p>У вас пока нет подписок.</p><Link className="store-action" to="/">Выбрать бокс</Link>
      </div> : <ul className="account-subscriptions">
        {subscriptions.data.map(order => {
          const weeklyPrice = order.weeklyPrice ?? order.plan?.pricePerWeek;
          return <li key={order.id} className="account-panel account-subscription">
            <div className="account-subscription-head">
              <div>
                <span className="account-status" data-muted={order.deliverySuspended || order.paused || order.skipsUpcoming}>
                  {subscriptionStatus(order)}
                </span>
                <h3>{order.plan?.title || 'Бокс'}</h3>
              </div>
              {weeklyPrice != null && <p className="account-price"><strong>{price.format(weeklyPrice)} BYN</strong> в неделю</p>}
            </div>
            <dl className="account-facts">
              <div><dt>Доставка</dt><dd>{deliveryDayName(order.deliveryDay)} · {deliveryAddressText(order)}<DeliveryPointLink point={order.deliveryPoint} /></dd></div>
              <div><dt>Ближайшая доставка</dt><dd>{order.nextDeliveryDate ? formatDeliveryDate(order.nextDeliveryDate) : 'Не запланирована'}</dd></div>
              <div><dt>Оплата</dt><dd>{paymentMethods[order.paymentMethod] || 'Не выбрана'}</dd></div>
              <div><dt>Человек в боксе</dt><dd>{order.portions ?? order.plan?.persons ?? '—'}</dd></div>
            </dl>
            {!!order.selectedDishes?.length && <p className="account-help">{order.selectedDishes.join(' · ')}</p>}
            <SubscriptionControls order={order} onUpdate={updated => subscriptions.setData(current =>
              current.map(item => item.id === updated.id ? updated : item))} />
            <div className="account-subscription-actions">
              <Link to={`/account/chat/${order.id}`} className="account-button">
                Открыть чат <UnreadBadge count={unread[order.id]} />
              </Link>
              <button className="account-button account-danger" disabled={cancelling !== null}
                onClick={() => handleCancelOrder(order)}>{cancelling === order.id ? 'Отменяем…' : 'Отменить подписку'}</button>
            </div>
          </li>;
        })}
      </ul>
    )}
  </section>;
}
