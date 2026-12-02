"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

import { FIRE_WORDS, QUESTIONS, QUIZ_END, QUIZ_START } from "./quiz";
import styles from "./sabyr.module.css";

const TOTAL = QUESTIONS.length;

interface SabyrQuizProps {
  title: string;
  text: string[];
  heading: RefObject<HTMLHeadingElement>;
  /** Слова, которые разлетаются по экрану. */
  onBurst: (words: readonly string[]) => void;
  onDone: () => void;
}

function Machine({ fired }: { fired: boolean }) {
  return (
    <svg className={styles.machine} data-fired={fired} viewBox="0 0 320 200" aria-hidden="true">
      <path d="M92 168l-14 26M198 168l14 26" stroke="#756c90" strokeWidth="10" strokeLinecap="round" />
      <path d="M72 92a36 36 0 0 1 72 0z" fill="#f8dfa4" className={styles.dome} />
      <g transform="rotate(-28 190 104)">
        <rect x="178" y="86" width="84" height="36" rx="10" fill="#756c90" />
        <rect x="200" y="82" width="10" height="44" rx="5" fill="#f3d9dc" />
        <rect x="222" y="82" width="10" height="44" rx="5" fill="#f3d9dc" />
        <rect x="252" y="76" width="16" height="56" rx="8" fill="#f8dfa4" />
        <circle cx="272" cy="104" r="12" className={styles.ray} />
        <circle cx="272" cy="104" r="12" className={styles.ray} />
      </g>
      <rect x="54" y="90" width="172" height="84" rx="26" fill="#9388ad" />
      <circle cx="92" cy="114" r="13" fill="#fff8e6" />
      <path d="M92 114l7-8" stroke="#2c3247" strokeWidth="3" strokeLinecap="round" />
      <circle cx="136" cy="114" r="7" fill="#f3b9b4" />
      <circle cx="160" cy="114" r="7" fill="#f8dfa4" />
      <circle cx="184" cy="114" r="7" fill="#bfe0c8" />
      <rect x="72" y="136" width="136" height="26" rx="13" fill="#fff8e6" />
      <text x="140" y="154" textAnchor="middle" className={styles.plate}>
        Сабыроинатор
      </text>
    </svg>
  );
}

export function SabyrQuiz({ title, text, heading, onBurst, onDone }: SabyrQuizProps) {
  const [index, setIndex] = useState(-1);
  const [picks, setPicks] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [fired, setFired] = useState(0);
  const reply = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const shown = useRef(index);

  const question = index >= 0 && index < TOTAL ? QUESTIONS[index] : null;
  const last = question && picks.length > 0 ? question.options[picks[picks.length - 1]] : null;
  const solved = Boolean(last?.right);

  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [heading, index]);

  useEffect(() => {
    if (picks.length === 0) return;
    if (solved) nextButton.current?.focus({ preventScroll: true });
    (solved ? nextButton : reply).current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [picks, solved]);

  const pick = (option: number) => {
    if (!question || solved || picks.includes(option)) return;
    if (question.options[option].right && picks.length === 0) setScore((was) => was + 1);
    setPicks([...picks, option]);
  };

  const next = () => {
    setPicks([]);
    setIndex(index + 1);
  };

  if (index === -1) {
    return (
      <div className={styles.center}>
        <span className={styles.host} data-host="capybara" data-big="true" aria-hidden="true" />
        <h1 ref={heading} tabIndex={-1} className={styles.title}>
          {title}
        </h1>
        {text.map((line) => (
          <p key={line} className={styles.line}>
            {line}
          </p>
        ))}
        <div className={styles.actions}>
          <button type="button" className={styles.main} onClick={next}>
            {QUIZ_START}
          </button>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className={styles.center}>
        <Machine key={fired} fired={fired > 0} />
        <h1 ref={heading} tabIndex={-1} className={styles.title}>
          {fired ? QUIZ_END.firedTitle : QUIZ_END.title}
        </h1>
        <p className={styles.line} aria-live="polite">
          {fired
            ? QUIZ_END.firedText
            : score === TOTAL
              ? QUIZ_END.perfect
              : `С первой попытки: ${score} из ${TOTAL}. ${QUIZ_END.other}`}
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.main}
            data-ready={fired === 0}
            onClick={() => {
              setFired((was) => was + 1);
              onBurst(FIRE_WORDS);
            }}
          >
            {fired ? QUIZ_END.again : QUIZ_END.fire}
          </button>
          <button type="button" className={fired ? styles.main : styles.quiet} onClick={onDone}>
            Дальше
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.lamps} role="img" aria-label={`Вопрос ${index + 1} из ${TOTAL}`}>
        {QUESTIONS.map((item, i) => (
          <span key={item.ask} data-on={i < index || (i === index && solved)} data-now={i === index} />
        ))}
      </div>

      <h1 ref={heading} tabIndex={-1} className={styles.title}>
        {question.ask}
      </h1>

      <div className={styles.options}>
        {question.options.map((option, i) => {
          const picked = picks.includes(i);
          const state = picked ? (option.right ? "right" : "wrong") : solved ? "off" : "idle";
          return (
            <button
              key={option.text}
              type="button"
              className={styles.option}
              data-state={state}
              aria-disabled={state !== "idle"}
              onClick={() => pick(i)}
            >
              {option.text}
              {state === "right" && (
                <span className={styles.confetti} aria-hidden="true">
                  {Array.from({ length: 14 }, (_, n) => (
                    <i key={n} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div ref={reply} aria-live="polite">
        {last && (
          <div key={last.text} className={styles.reply}>
            <span
              className={styles.host}
              data-host={last.by ?? (last.right ? "crown" : "hamster")}
              aria-hidden="true"
            />
            <p className={styles.bubble}>{last.reply}</p>
          </div>
        )}
      </div>

      {solved && (
        <div className={styles.actions}>
          <button ref={nextButton} type="button" className={styles.main} data-ready="true" onClick={next}>
            {index === TOTAL - 1 ? "Узнать результат" : "Следующий вопрос"}
          </button>
        </div>
      )}
    </div>
  );
}
