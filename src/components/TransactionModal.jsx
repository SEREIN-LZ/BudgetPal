import { useState } from 'react';
import { toDateKey, toMonthKey } from '../lib/date.js';
import { CATEGORY_NAMES } from '../lib/categories.js';
import { roundMoney } from '../lib/utils.js';
import Modal from './Modal.jsx';
import TransactionFields from './TransactionFields.jsx';

function defaultValues(selectedMonth, transaction) {
  if (transaction) {
    return {
      amount: String(transaction.amount ?? ''),
      merchant: transaction.merchant || '',
      date: transaction.date || '',
      note: transaction.note || '',
      category: CATEGORY_NAMES.includes(transaction.category) ? transaction.category : '其他',
    };
  }
  const todayKey = toDateKey();
  const date =
    toMonthKey() === selectedMonth ? todayKey : `${selectedMonth}-${String(1).padStart(2, '0')}`;
  return {
    amount: '',
    merchant: '',
    date,
    note: '',
    category: '其他',
  };
}

export default function TransactionModal({
  selectedMonth,
  transaction,
  onClose,
  onSubmit,
}) {
  const editing = Boolean(transaction);
  const [values, setValues] = useState(() => defaultValues(selectedMonth, transaction));
  const [error, setError] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const amount = Number(values.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('请输入大于 0 的金额。');
      return;
    }
    if (!values.date) {
      setError('请选择日期。');
      return;
    }
    const merchant = String(values.merchant || '').trim();
    if (!merchant) {
      setError('写一下商户或用途，之后才好找。');
      return;
    }
    onSubmit({
      ...transaction,
      amount: roundMoney(amount),
      merchant,
      note: String(values.note || '').trim(),
      date: values.date,
      category: values.category,
    });
  }

  return (
    <Modal
      title={editing ? '编辑这笔' : '记一笔'}
      eyebrow={editing ? '修改明细' : '手动记账'}
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit} className="tx-form-wrap">
        <TransactionFields
          value={values}
          onChange={(next) => {
            setValues(next);
            if (error) setError('');
          }}
          autoCategory={!editing}
          idPrefix={editing ? 'edit-tx' : 'new-tx'}
        />
        {error ? <div className="form-error">{error}</div> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="btn btn-primary">
            {editing ? '保存修改' : '记下这笔'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
