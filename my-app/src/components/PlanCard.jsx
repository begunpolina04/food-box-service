import { Link } from 'react-router-dom';
import { boxPhoto, price } from '../boxPresentation';
import BoxPhoto from './BoxPhoto';

export default function PlanCard({ plan, onToggle, onEdit, onDelete, visibilityPending, panelRef }) {
  const hasPhoto = boxPhoto(plan).theme !== 'neutral' || plan.photoKey;
  return <article className="catalog-inspector" ref={panelRef} tabIndex={-1} aria-labelledby="inspected-box">
    <div className="catalog-inspector-hero">
      <div className="catalog-inspector-cover">
        {hasPhoto ? <BoxPhoto plan={plan} className="catalog-inspector-photo" /> :
          <div className="catalog-no-photo">Фото пока нет</div>}
      </div>
      <div className="catalog-inspector-title">
        <span className="catalog-inspector-status">
          <span data-active={plan.isActive} aria-hidden="true" />
          {plan.isActive ? 'В каталоге' : 'Скрыт · доставка приостановлена'}
        </span>
        <h2 id="inspected-box">{plan.title}</h2>
        {plan.description && <p>{plan.description}</p>}
      </div>
    </div>

    <dl className="catalog-inspector-facts">
      <div><dt>Цена за неделю</dt><dd>{price.format(plan.pricePerWeek)} <small>BYN</small></dd></div>
      <div><dt>Количество человек</dt><dd>{plan.persons}</dd></div>
      <div><dt>Приёмов пищи в боксе</dt><dd>{plan.mealsPerWeek}</dd></div>
    </dl>

    <div className="catalog-inspector-body">
      <div className="catalog-inspector-actions">
        <button className="store-action" onClick={() => onEdit(plan)}>Изменить бокс</button>
        <Link className="admin-button" to={`/boxes/${plan.id}`}>Предпросмотр</Link>
      </div>
      <details className="catalog-inspector-menu">
        <summary>Меню <span>{plan.menu.length}</span></summary>
        {plan.menu.length ? <ul>
          {plan.menu.map(dish => <li key={dish.id}>{dish.name}</li>)}
        </ul> : <p>Меню пока пустое.</p>}
      </details>
      <div className="catalog-inspector-secondary">
        <button className="catalog-plain-action" disabled={visibilityPending}
          onClick={() => onToggle(plan)}>{plan.isActive ? 'Скрыть из каталога' : 'Опубликовать'}</button>
        <button className="catalog-plain-action admin-danger" onClick={() => onDelete(plan.id)}>Удалить бокс</button>
      </div>
    </div>
  </article>;
}
