import { useEffect, useRef, useState } from 'react';
import { Camera, ClipboardPaste, ImagePlus, RotateCcw, ScanLine } from 'lucide-react';
import { toDateKey } from '../lib/date.js';
import { recognizeReceipt, isImageFile } from '../lib/ocr.js';
import { roundMoney } from '../lib/utils.js';
import Modal from './Modal.jsx';
import TransactionFields from './TransactionFields.jsx';

const SAMPLE_IMAGES = [
  { id: 'receipt', label: '示例小票', file: 'receipt.png' },
  { id: 'order', label: '示例订单截图', file: 'order.png' },
];

function emptyValues() {
  return {
    amount: '',
    merchant: '',
    date: toDateKey(),
    note: '',
    category: '其他',
  };
}

function progressLabel(message) {
  const status = message?.status || '';
  if (status === 'loading tesseract core') return '正在准备识别组件';
  if (status === 'loading language traineddata') return '正在加载中文识别模型';
  if (status === 'initializing api') return '正在初始化识别';
  if (status === 'recognizing text') {
    return `正在识别文字 ${Math.round(Number(message.progress || 0) * 100)}%`;
  }
  return '正在识别';
}

function normalizeName(value) {
  return String(value || '').trim().replace(/\s+/g, '').toLowerCase();
}

function isLikelyDuplicate(values, amount, existing) {
  return existing.some(
    (transaction) =>
      transaction.date === values.date &&
      Math.abs(transaction.amount - amount) < 0.005 &&
      normalizeName(transaction.merchant) === normalizeName(values.merchant)
  );
}

export default function ScanModal({ onClose, onSave, transactions }) {
  const previewUrlRef = useRef('');
  const handleFileRef = useRef(null);
  const [stage, setStage] = useState('idle');
  const [previewUrl, setPreviewUrl] = useState('');
  const [progress, setProgress] = useState({ label: '正在加载识别组件', value: 0 });
  const [parsed, setParsed] = useState(null);
  const [values, setValues] = useState(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState(false);

  function revokePreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
    }
  }

  async function handleFile(file) {
    if (!file) return;
    if (!isImageFile(file)) {
      setError('请选择截图或小票照片。');
      setStage('error');
      return;
    }
    revokePreview();
    const nextPreviewUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextPreviewUrl;
    setPreviewUrl(nextPreviewUrl);
    setParsed(null);
    setValues(null);
    setError('');
    setDuplicateWarning(false);
    setProgress({ label: '正在准备识别组件', value: 0 });
    setStage('processing');

    try {
      const result = await recognizeReceipt(file, (message) => {
        setProgress({
          label: progressLabel(message),
          value: Number(message?.progress || 0),
        });
      });
      setParsed(result);
      setValues({
        amount: result.amount ? String(result.amount) : '',
        merchant: result.merchant || '',
        date: result.date || toDateKey(),
        note: result.note || '',
        category: result.category || '其他',
      });
      setStage('review');
    } catch (recognitionError) {
      setError(
        recognitionError?.message ||
          '这张图片没能识别出来。换一张更清楚的白底小票，或改用手动填写。'
      );
      setStage('error');
    }
  }

  handleFileRef.current = handleFile;

  useEffect(() => {
    const onPaste = (event) => {
      const items = [...(event.clipboardData?.items || [])];
      const imageItem = items.find((item) => item.type?.startsWith('image/'));
      if (!imageItem) return;
      event.preventDefault();
      const file = imageItem.getAsFile();
      if (file) handleFileRef.current?.(file);
    };
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('paste', onPaste);
      revokePreview();
    };
  }, []);

  async function loadSample(sample) {
    try {
      const base = import.meta.env.BASE_URL || '/';
      const response = await fetch(`${base}samples/${sample.file}`);
      if (!response.ok) throw new Error('sample');
      const blob = await response.blob();
      const file = new File([blob], sample.file, { type: blob.type || 'image/png' });
      await handleFile(file);
    } catch {
      setError('示例图片暂时打不开，可以直接上传一张截图或小票。');
      setStage('error');
    }
  }

  function useManual() {
    setValues(emptyValues());
    setParsed({ lowConfidence: true, rawText: '' });
    setPreviewUrl('');
    revokePreview();
    setStage('review');
  }

  function submit() {
    if (!values) return;
    const amount = Number(values.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('请填写大于 0 的金额。');
      return;
    }
    if (!values.date) {
      setError('请选择日期。');
      return;
    }
    const merchant = String(values.merchant || '').trim();
    if (!merchant) {
      setError('请填写商户或用途。');
      return;
    }
    const duplicate = isLikelyDuplicate(values, amount, transactions);
    if (duplicate && !duplicateWarning) {
      setDuplicateWarning(true);
      return;
    }
    onSave({
      amount: roundMoney(amount),
      merchant,
      date: values.date,
      note: String(values.note || '').trim(),
      category: values.category,
      source: 'ocr',
    });
  }

  return (
    <Modal title="拍小票记账" eyebrow="小票 / 订单截图 · 本地识别" onClose={onClose} size="lg">
      {stage === 'idle' || stage === 'error' ? (
        <div className="scan-stage">
          <label
            className={`dropzone scan-dropzone ${dragging ? 'dragging' : ''}`}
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
              <Camera size={28} strokeWidth={1.5} />
            </span>
            <strong>拍照或上传小票 / 订单截图</strong>
            <span className="dropzone-hint">
              自动提取商户、金额、日期和商品，图片只在本机识别。
            </span>
            <span className="scan-upload-button">
              <ImagePlus size={16} strokeWidth={1.8} />
              选择图片
            </span>
            <input
              className="visually-hidden"
              type="file"
              accept="image/*"
              onChange={(event) => {
                handleFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </label>

          <div className="scan-or">
            <span />
            <em>
              <ClipboardPaste size={14} strokeWidth={1.7} />
              也可以直接 Ctrl+V 粘贴截图
            </em>
            <span />
          </div>

          <div className="scan-samples">
            {SAMPLE_IMAGES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className="sample-button"
                onClick={() => loadSample(sample)}
              >
                <img src={`${import.meta.env.BASE_URL || '/'}samples/${sample.file}`} alt="" />
                <span>{sample.label}</span>
              </button>
            ))}
          </div>

          {stage === 'error' ? (
            <div className="scan-error">
              <div className="form-error">{error}</div>
              <button type="button" className="btn btn-ghost btn-small" onClick={useManual}>
                改为手动填写
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {stage === 'processing' ? (
        <div className="scan-processing" role="status">
          <div className="scan-preview-frame">
            {previewUrl ? <img src={previewUrl} alt="待识别的小票预览" /> : null}
          </div>
          <div className="scan-progress-copy">
            <span className="spinner" aria-hidden="true" />
            <strong>{progress.label}</strong>
            <span>
              {progress.label.includes('文字')
                ? '正在把图片里的字读出来'
                : '第一次使用会花几秒钟加载识别模型'}
            </span>
            <div className="scan-progress">
              <span style={{ width: `${Math.round(progress.value * 100)}%` }} />
            </div>
          </div>
        </div>
      ) : null}

      {stage === 'review' && values ? (
        <div className="scan-review">
          <aside className="scan-side">
            {previewUrl ? (
              <div className="scan-preview-frame">
                <img src={previewUrl} alt="识别的小票预览" />
              </div>
            ) : (
              <div className="scan-preview-frame scan-no-image">
                <ScanLine size={28} strokeWidth={1.4} />
                <span>手动填写</span>
              </div>
            )}
            {parsed?.lowConfidence ? (
              <div className="scan-warning">
                识别把握一般，建议先核对金额、商户和日期。
              </div>
            ) : null}
            <button
              type="button"
              className="text-link scan-retry"
              onClick={() => {
                setStage('idle');
                setParsed(null);
                setValues(null);
                revokePreview();
                setPreviewUrl('');
              }}
            >
              <RotateCcw size={14} strokeWidth={1.8} />
              换一张
            </button>
          </aside>

          <section className="scan-form">
            <div className="scan-form-title">
              <strong>确认这笔消费</strong>
              <span>识别结果可以修改，确认后才会入账。</span>
            </div>
            <TransactionFields
              value={values}
              onChange={(next) => {
                setValues(next);
                setDuplicateWarning(false);
                if (error) setError('');
              }}
              autoCategory={false}
              idPrefix="ocr-tx"
            />
            {error ? <div className="form-error">{error}</div> : null}
            {duplicateWarning ? (
              <div className="duplicate-warning">
                已有一笔日期、金额和商户都相同的记录。确认不是重复账单后，可以再点一次「仍然入账」。
              </div>
            ) : null}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                取消
              </button>
              <button type="button" className="btn btn-primary" onClick={submit}>
                {duplicateWarning ? '仍然入账' : '确认入账'}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </Modal>
  );
}
