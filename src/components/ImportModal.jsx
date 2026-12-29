import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import { analyzeCsvFile, sampleCsv } from '../lib/csv.js';
import { dateLabel } from '../lib/date.js';
import { formatMoney } from '../lib/utils.js';
import Modal from './Modal.jsx';

function triggerDownload(filename, text) {
  const blob = new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ImportModal({ selectedMonth, transactions, onClose, onConfirm }) {
  const inputRef = useRef(null);
  const [stage, setStage] = useState('idle');
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function handleFile(file) {
    if (!file) return;
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) {
      setError('请选择 CSV 文件。支付宝、微信和多数银行都能导出这种格式。');
      setStage('error');
      return;
    }
    setError('');
    setResult(null);
    setStage('parsing');
    try {
      // Let the browser paint the parsing state before doing the work.
      await new Promise((resolve) => window.setTimeout(resolve, 30));
      const next = await analyzeCsvFile(file, transactions);
      if (!next.ok) {
        setError(next.error || '这个 CSV 没能读取，请检查表头。');
        setStage('error');
        return;
      }
      setResult(next);
      setStage('review');
    } catch (parseError) {
      setError(parseError?.message || '这个 CSV 没能读取，请检查文件内容。');
      setStage('error');
    }
  }

  function handleConfirm() {
    if (!result?.transactions?.length) return;
    onConfirm(result);
  }

  const report = result?.report;
  const preview = result?.transactions?.slice(0, 5) || [];
  const skipped = report ? report.nonExpense + report.otherSkipped : 0;

  return (
    <Modal title="导入账单" eyebrow="CSV 自动清洗" onClose={onClose} size="lg">
      {stage === 'idle' || stage === 'error' ? (
        <div className="import-stage">
          <button
            type="button"
            className={`dropzone ${dragging ? 'dragging' : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              handleFile(event.dataTransfer.files?.[0]);
            }}
          >
            <span className="dropzone-icon">
              <FileSpreadsheet size={27} strokeWidth={1.5} />
            </span>
            <strong>把 CSV 拖到这里，或点击选择</strong>
            <span className="dropzone-hint">
              自动识别日期、金额、商户和收/支；重复与非支出会被跳过。
            </span>
          </button>
          <input
            ref={inputRef}
            className="visually-hidden"
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/plain"
            onChange={(event) => {
              handleFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          {stage === 'error' ? <div className="form-error import-error">{error}</div> : null}
          <div className="import-idle-footer">
            <div className="import-help">
              <span>支持支付宝、微信支付等常见导出格式</span>
              <button
                type="button"
                className="text-link"
                onClick={() => triggerDownload(`月余示例账单-${selectedMonth}.csv`, sampleCsv(selectedMonth))}
              >
                <Download size={14} strokeWidth={1.8} />
                下载示例 CSV
              </button>
            </div>
            <div className="import-path">日期 · 金额 · 商户 / 交易对方 · 商品 / 备注 · 收/支</div>
          </div>
        </div>
      ) : null}

      {stage === 'parsing' ? (
        <div className="loading-stage" role="status">
          <span className="spinner" aria-hidden="true" />
          <strong>正在读取并清洗账单</strong>
          <span>去重、识别收支、自动分类。</span>
        </div>
      ) : null}

      {stage === 'review' && result ? (
        <div className="import-stage">
          <div className="import-file">
            <div className="import-file-icon">
              <FileSpreadsheet size={20} strokeWidth={1.6} />
            </div>
            <div>
              <strong>{result.fileName}</strong>
              <span>
                {report.imported > 0
                  ? `识别到 ${report.imported} 笔可入账支出`
                  : '没有发现新的可入账支出'}
              </span>
            </div>
            <button type="button" className="icon-ghost" onClick={() => setStage('idle')} aria-label="重新选择文件">
              <RotateCcw size={16} />
            </button>
          </div>

          <div className="import-metrics">
            <div>
              <span>读取</span>
              <strong>{report.totalRows}</strong>
              <small>行</small>
            </div>
            <div className="metric-good">
              <span>可导入</span>
              <strong>{report.imported}</strong>
              <small>笔</small>
            </div>
            <div>
              <span>重复</span>
              <strong>{report.duplicates}</strong>
              <small>笔</small>
            </div>
            <div>
              <span>非支出</span>
              <strong>{report.nonExpense + report.otherSkipped}</strong>
              <small>笔</small>
            </div>
            <div>
              <span>未识别</span>
              <strong>{report.invalid}</strong>
              <small>行</small>
            </div>
          </div>

          {skipped > 0 ? (
            <div className="import-note">
              已跳过 {skipped} 笔收入、退款或非有效交易，不会混进支出。
            </div>
          ) : null}

          {preview.length > 0 ? (
            <div className="import-preview">
              <div className="import-preview-head">
                <span>即将入账</span>
                <span>分类由规则自动判断，导入后仍可修改</span>
              </div>
              <div className="import-preview-list">
                {preview.map((transaction) => (
                  <div className="import-row" key={transaction.id}>
                    <span className="import-date">{dateLabel(transaction.date)}</span>
                    <span className="import-merchant">
                      {transaction.merchant}
                      {transaction.note ? <small>{transaction.note}</small> : null}
                    </span>
                    <span className="category-pill">{transaction.category}</span>
                    <strong>{formatMoney(transaction.amount)}</strong>
                  </div>
                ))}
              </div>
              {result.transactions.length > preview.length ? (
                <div className="import-more">还有 {result.transactions.length - preview.length} 笔，确认后一起入账</div>
              ) : null}
            </div>
          ) : (
            <div className="empty-import">
              <strong>
                {report.duplicates > 0
                  ? '这些账单已经在账本里了'
                  : '没有可导入的支出'}
              </strong>
              <span>
                {report.duplicates > 0
                  ? '已根据日期、金额、商户和备注识别为重复记录。'
                  : '可能是文件里没有支出行，或表头没有识别到金额。'}
              </span>
            </div>
          )}

          <div className="import-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setStage('idle');
                setResult(null);
              }}
            >
              换一个文件
            </button>
            {preview.length > 0 ? (
              <button type="button" className="btn btn-primary" onClick={handleConfirm}>
                <Upload size={15} strokeWidth={1.8} />
                导入 {report.imported} 笔
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onClose}>
                知道了
              </button>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
