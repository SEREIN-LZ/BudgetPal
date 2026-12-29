import { useState } from 'react';
import { CATEGORIES, categoryColor, inferCategory } from '../lib/categories.js';

export default function TransactionFields({ value, onChange, autoCategory = false, idPrefix = 'tx' }) {
  const [categoryTouched, setCategoryTouched] = useState(!autoCategory);

  function updateField(field, nextValue) {
    const next = { ...value, [field]: nextValue };
    if (autoCategory && !categoryTouched) {
      next.category = inferCategory(next.merchant, next.note);
    }
    onChange(next);
  }

  return (
    <div className="tx-form">
      <div className="field amount-field">
        <label htmlFor={`${idPrefix}-amount`}>金额</label>
        <div className="amount-input">
          <span>¥</span>
          <input
            id={`${idPrefix}-amount`}
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            placeholder="0.00"
            value={value.amount}
            onChange={(event) => updateField('amount', event.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-merchant`}>商户 / 说明</label>
        <input
          id={`${idPrefix}-merchant`}
          type="text"
          maxLength={40}
          placeholder="比如：喜茶、地铁、书店"
          value={value.merchant}
          onChange={(event) => updateField('merchant', event.target.value)}
        />
      </div>

      <div className="field field-row">
        <div>
          <label htmlFor={`${idPrefix}-date`}>日期</label>
          <input
            id={`${idPrefix}-date`}
            type="date"
            value={value.date}
            onChange={(event) => updateField('date', event.target.value)}
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-note`}>备注</label>
          <input
            id={`${idPrefix}-note`}
            type="text"
            maxLength={60}
            placeholder="可选"
            value={value.note}
            onChange={(event) => updateField('note', event.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <span className="field-label">分类</span>
        <div className="category-picker" role="group" aria-label="选择分类">
          {CATEGORIES.map((category) => (
            <button
              key={category.name}
              type="button"
              className={`category-option ${value.category === category.name ? 'active' : ''}`}
              onClick={() => {
                setCategoryTouched(true);
                onChange({ ...value, category: category.name });
              }}
              aria-pressed={value.category === category.name}
            >
              <span
                className="category-dot"
                style={{ background: categoryColor(category.name) }}
                aria-hidden="true"
              />
              {category.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
