import { useState } from 'react';
import { boxPhoto } from '../boxPresentation';

const nutritionFields = [['kcal', 'Калории, ккал'], ['protein', 'Белки, г'], ['fat', 'Жиры, г'], ['carbs', 'Углеводы, г']];

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const emptyDish = () => ({ id: crypto.randomUUID(), name: '', ingredients: '', allergens: '' });

export default function PlanForm({ onSave, editingPlan, onCancel }) {
  const [menu, setMenu] = useState(editingPlan?.menu ?? []);
  const [photo, setPhoto] = useState(undefined);
  const [reading, setReading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  function changeDish(id, field, value) {
    setMenu(current => current.map(dish => dish.id === id ? { ...dish, [field]: value } : dish));
  }

  function changeNutrition(id, field, value) {
    setMenu(current => current.map(dish => dish.id === id ?
      { ...dish, nutrition: { ...dish.nutrition, [field]: value } } : dish));
  }

  async function selectPhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Выберите JPG, PNG или WebP размером до 2 МБ.');
      event.target.value = '';
      return;
    }
    setReading(true);
    setError('');
    try {
      setPhoto(await readPhoto(file));
    } catch {
      setError('Не удалось прочитать файл.');
    } finally {
      setReading(false);
    }
  }

  const previewSrc = photo === undefined && editingPlan ? boxPhoto(editingPlan).url : photo;

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const completeNutrition = menu.every(dish => !Object.values(dish.nutrition ?? {}).some(value => value !== '') ||
      nutritionFields.every(([key]) => dish.nutrition[key] !== '' && dish.nutrition[key] != null));
    if (!completeNutrition) {
      setError('Для КБЖУ заполните все четыре значения либо оставьте их пустыми.');
      return;
    }
    setPending(true);
    setError('');
    try {
      await onSave({
        title: fields.get('title').trim(),
        description: fields.get('description').trim(),
        pricePerWeek: Number(fields.get('price')),
        persons: Number(fields.get('persons')),
        mealsPerWeek: Number(fields.get('mealsPerWeek')),
        photoUpload: photo,
        isActive: editingPlan?.isActive ?? true,
        menu: menu.map(dish => ({
          ...dish, name: dish.name.trim(),
          ingredients: dish.ingredients.trim(), allergens: dish.allergens.trim(),
          nutrition: nutritionFields.every(([key]) => dish.nutrition?.[key] != null && dish.nutrition[key] !== '')
            ? Object.fromEntries(nutritionFields.map(([key]) => [key, Number(dish.nutrition[key])])) : null,
        })),
      });
    } catch (failure) {
      setError(failure.response?.data?.error || 'Не удалось сохранить бокс.');
    } finally {
      setPending(false);
    }
  }

  return <div className="modal-overlay" onClick={pending ? undefined : onCancel}>
    <div className="modal-content plan-admin-form" onClick={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="plan-form-title">
      <div className="modal-header">
        <h2 id="plan-form-title">{editingPlan ? 'Редактировать бокс' : 'Новый бокс'}</h2>
        <button className="btn-close" aria-label="Закрыть" onClick={onCancel} disabled={pending}>×</button>
      </div>
      <form onSubmit={submit} className="modal-form">
        <div className="form-group">
          <label>Название<input name="title" className="plan-input" defaultValue={editingPlan?.title} maxLength={255} required /></label>
          <label>Описание<textarea name="description" className="plan-input" defaultValue={editingPlan?.description} maxLength={255} required /></label>
          <label>Цена полного набора в неделю, BYN<input name="price" className="plan-input" type="number" step="0.01"
            min="0.01" max="9999999" defaultValue={editingPlan?.pricePerWeek} required /></label>
          <label>Человек в базовом боксе<input name="persons" className="plan-input" type="number"
            min="1" max={Math.max(6, editingPlan?.persons ?? 1)} defaultValue={editingPlan?.persons ?? 1} required /></label>
          <label>Приёмов пищи в базовом боксе<input name="mealsPerWeek" className="plan-input" type="number"
            min="1" max={Math.max(14, editingPlan?.mealsPerWeek ?? 1)} defaultValue={editingPlan?.mealsPerWeek ?? 5} required /></label>
          <label htmlFor="plan-photo">Фото бокса</label>
          <input id="plan-photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={pending || reading}
            onChange={selectPhoto} />
          <small>JPG, PNG или WebP до 2 МБ</small>
          {previewSrc && <div className="admin-photo-preview">
            <img src={previewSrc} alt="Предпросмотр фото бокса" />
            <button type="button" className="btn btn-icon" onClick={() => {
              setPhoto(null);
              document.getElementById('plan-photo').value = '';
            }}>Убрать фото</button>
          </div>}
        </div>
        <h3>Меню бокса</h3>
        {menu.map((dish, index) => <fieldset className="plan-menu-fields" key={dish.id}>
          <legend>Блюдо {index + 1}</legend>
          <label>Название<input className="plan-input" value={dish.name} maxLength={120} required onChange={event => changeDish(dish.id, 'name', event.target.value)} /></label>
          <label>Ингредиенты<textarea className="plan-input" value={dish.ingredients} maxLength={600} required onChange={event => changeDish(dish.id, 'ingredients', event.target.value)} /></label>
          <label>Аллергены<input className="plan-input" value={dish.allergens} maxLength={250} onChange={event => changeDish(dish.id, 'allergens', event.target.value)} /></label>
          <div className="admin-nutrition-fields">
            {nutritionFields.map(([key, label]) => <label key={key}>{label}
              <input className="plan-input" type="number" step="0.1" min="0" max={key === 'kcal' ? 3500 : 500}
                value={dish.nutrition?.[key] ?? ''} onChange={event => changeNutrition(dish.id, key, event.target.value)} />
            </label>)}
          </div>
          <button type="button" className="btn btn-icon btn-danger" onClick={() => setMenu(current => current.filter(item => item.id !== dish.id))}>Убрать блюдо</button>
        </fieldset>)}
        <button type="button" className="btn btn-icon" disabled={menu.length >= 14} onClick={() => setMenu(current => [...current, emptyDish()])}>Добавить блюдо</button>
        {error && <p role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" onClick={onCancel} className="btn btn-cancel" disabled={pending}>Отмена</button>
          <button type="submit" className="btn btn-add" disabled={pending || reading}>{pending ? 'Сохраняем…' : 'Сохранить бокс'}</button>
        </div>
      </form>
    </div>
  </div>;
}
