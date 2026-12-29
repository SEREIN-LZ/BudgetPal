import { useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { answerQuestion } from '../lib/query.js';

const CHIPS = ['这个月还剩多少？', '哪类花得最多？'];

export default function QueryCard({ transactions, monthKey, budget, today }) {
  const [input, setInput] = useState('这个月奶茶花了多少？');
  const [activeQuestion, setActiveQuestion] = useState('这个月奶茶花了多少？');

  const answer = answerQuestion(activeQuestion, {
    transactions,
    monthKey,
    budget,
    today,
  });

  function ask(nextQuestion) {
    const question = String(nextQuestion ?? input).trim();
    if (!question) return;
    setInput(question);
    setActiveQuestion(question);
  }

  return (
    <section className="panel query" aria-label="自然语言问账">
      <div className="panel-head">
        <h2>问一句</h2>
      </div>
      <form
        className="query-box"
        onSubmit={(event) => {
          event.preventDefault();
          ask();
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="这个月奶茶花了多少？"
          maxLength={48}
          aria-label="输入问题"
        />
        <button type="submit" aria-label="提问">
          <ArrowUp size={14} strokeWidth={2} />
        </button>
      </form>
      {answer ? (
        <div className={`answer ${answer.ok === false ? 'answer-muted' : ''}`} aria-live="polite">
          <div className="answer-row">
            <span>{answer.title}</span>
            <strong>{answer.display}</strong>
          </div>
          <div className="answer-note">{answer.meta}</div>
          {answer.items?.length ? (
            <div className="answer-items">
              {answer.items.slice(0, 4).map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="query-prompts">
        {CHIPS.map((chip) => (
          <button key={chip} type="button" onClick={() => ask(chip)}>
            {chip}
          </button>
        ))}
      </div>
    </section>
  );
}
