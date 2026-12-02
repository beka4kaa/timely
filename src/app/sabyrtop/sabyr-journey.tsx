"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MutableRefObject } from "react";

import { FINALE, INTRO, SPARKS, START_VOLUME, STEPS } from "./content";
import { SabyrQuiz } from "./sabyr-quiz";
import styles from "./sabyr.module.css";

const COUNT = STEPS.length;
const START = -1;
const END = COUNT;
const SPARK_LIFE_MS = 4200;
const MAX_SPARKS = 10;

interface Spark {
  id: number;
  x: number;
  y: number;
  text: string;
}

/** Место точки на тропинке в процентах: слева направо и вверх, к солнцу. */
function dotPlace(index: number) {
  const t = COUNT === 1 ? 0.5 : index / (COUNT - 1);
  return { x: 10 + t * 80, y: 78 - t * 52 + Math.sin(t * Math.PI * 2) * 9 };
}

/** Тропинка через все точки: плавная кривая в поле 100×100. */
function trailPath() {
  const points = [{ x: -4, y: 84 }, ...STEPS.map((_, i) => dotPlace(i)), { x: 104, y: 20 }];
  return points.slice(1).reduce((d, point, i) => {
    const from = points[i];
    const mid = (from.x + point.x) / 2;
    return `${d} C ${mid} ${from.y} ${mid} ${point.y} ${point.x} ${point.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
}

const TRAIL = trailPath();

/** На iPhone и iPad громкость видео всегда 1, сколько её ни задавай. */
function canSetVolume() {
  const probe = document.createElement("video");
  probe.volume = 0.5;
  return probe.volume === 0.5;
}

interface StepVideoProps {
  file: string;
  title: string;
  /** Общая на все точки: если звук подвинули, следующее видео начнётся так же. */
  volume: MutableRefObject<number>;
  onEnded: () => void;
}

function StepVideo({ file, title, volume, onEnded }: StepVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [tall, setTall] = useState(false);
  // Видео появляется только после нажатия, на сервере его нет: браузер спрашивать можно.
  const [src] = useState(() => `/sabyrtop/${canSetVolume() ? "" : "quiet/"}${file}`);

  // Точку открыли нажатием, поэтому звук обычно разрешён. Если браузер запретил,
  // остаётся обычная кнопка воспроизведения.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.volume = volume.current;
    video.play().catch(() => {});
  }, [volume]);

  return (
    <video
      ref={ref}
      className={styles.video}
      data-tall={tall}
      src={src}
      aria-label={title}
      controls
      playsInline
      preload="auto"
      onLoadedMetadata={(event) => {
        const { videoWidth, videoHeight } = event.currentTarget;
        setTall(videoHeight > videoWidth);
      }}
      onVolumeChange={(event) => {
        volume.current = event.currentTarget.volume;
      }}
      onEnded={onEnded}
    />
  );
}

export function SabyrJourney() {
  const [at, setAt] = useState(START);
  const [opened, setOpened] = useState(0);
  const [ready, setReady] = useState(false);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const volume = useRef(START_VOLUME);
  const nextSpark = useRef(0);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);

  const go = useCallback((next: number) => {
    clearTimers();
    setAt(next);
    setReady(false);
    setSparks([]);
    window.scrollTo({ top: 0 });
    if (next >= 0) setOpened((was) => Math.max(was, Math.min(next + 1, COUNT)));
  }, [clearTimers]);

  // Читалка экрана и клавиатура идут за сменой точки.
  useEffect(() => {
    if (at !== START) heading.current?.focus({ preventScroll: true });
  }, [at]);

  useEffect(() => clearTimers, [clearTimers]);

  const later = useCallback((run: () => void, ms: number) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, ms);
    timers.current.add(timer);
  }, []);

  const addSpark = useCallback((x: number, y: number, text?: string) => {
    const id = nextSpark.current++;
    const spark = { id, x, y, text: text ?? SPARKS[id % SPARKS.length] };
    setSparks((all) => [...all.slice(-(MAX_SPARKS - 1)), spark]);
    later(() => setSparks((all) => all.filter((item) => item.id !== id)), SPARK_LIFE_MS);
  }, [later]);

  /** Залп Сабыроинатора: слова разлетаются по всему экрану, по очереди слева и справа. */
  const burst = useCallback((texts: readonly string[]) => {
    texts.forEach((text, i) =>
      later(() => addSpark((i % 2 ? 56 : 8) + Math.random() * 36, 16 + Math.random() * 64, text), i * 140),
    );
  }, [addSpark, later]);

  /** Огонёк с кнопки загорается над словами или под ними, чтобы их не закрыть. */
  const addSparkNearWords = () => {
    const rect = words.current?.getBoundingClientRect();
    const height = window.innerHeight;
    const bands = [
      [90, (rect?.top ?? height) - 40],
      [(rect?.bottom ?? height) + 90, height - 50],
    ].filter(([from, to]) => to - from > 20);
    const [from, to] = bands[Math.floor(Math.random() * bands.length)] ?? [60, 90];
    addSpark(14 + Math.random() * 72, ((from + Math.random() * (to - from)) / height) * 100);
  };

  const step = at >= 0 && at < COUNT ? STEPS[at] : null;
  const video = step?.video;
  const done = at === END;
  const progress = opened / COUNT;
  const mode = step ? "step" : done ? "end" : "start";

  return (
    <main
      className={styles.page}
      data-mode={mode}
      style={{ "--sabyr-p": done ? 1 : progress * 0.8 } as CSSProperties}
      onPointerDown={(event) => {
        if (!done || (event.target as Element).closest("button")) return;
        addSpark((event.clientX / window.innerWidth) * 100, (event.clientY / window.innerHeight) * 100);
      }}
    >
      <div className={styles.sky} aria-hidden="true">
        <div className={styles.sun} />
        <svg className={styles.hills} viewBox="0 0 1440 520" preserveAspectRatio="none">
          <path className={styles.hillFar} d="M0 190C150 120 270 110 400 168S640 250 790 170 1040 60 1180 118 1360 190 1440 150V520H0Z" />
          <path className={styles.hillMid} d="M0 300C180 230 320 236 480 284S800 360 980 280 1260 180 1440 246V520H0Z" />
          <path className={styles.hillNear} d="M0 410C220 350 420 366 640 404S1080 430 1440 350V520H0Z" />
        </svg>
      </div>

      {sparks.map((spark) => (
        <span
          key={spark.id}
          className={styles.spark}
          style={{ left: `clamp(5rem, ${spark.x}%, calc(100% - 5rem))`, top: `${spark.y}%` }}
        >
          {spark.text}
        </span>
      ))}

      <section key={at} className={styles.scene} data-video={video ? "yes" : "no"} data-paper={step?.letter || step?.quiz ? "yes" : "no"}>
        {video && step && (
          <StepVideo file={video} title={step.title} volume={volume} onEnded={() => setReady(true)} />
        )}

        <div ref={words} className={styles.words}>
          {step?.quiz ? (
            <SabyrQuiz
              title={step.title}
              text={step.text}
              heading={heading}
              onBurst={burst}
              onDone={() => go(at + 1)}
            />
          ) : (
            <>
              <h1 ref={heading} tabIndex={-1} className={styles.title}>
                {step ? step.title : done ? FINALE.title : INTRO.title}
              </h1>

              {(step ? step.text : done ? FINALE.text : [INTRO.text]).map((line) => (
                <p key={line} className={styles.line}>
                  {line}
                </p>
              ))}
              {step?.letter && (
                <>
                  <p className={styles.sign}>{step.letter.sign}</p>
                  <p className={styles.line}>{step.letter.ps}</p>
                </>
              )}

              <div className={styles.actions}>
                {mode === "start" && (
                  <button type="button" className={styles.main} onClick={() => go(0)}>
                    {INTRO.button}
                  </button>
                )}
                {step && (
                  <button type="button" className={styles.main} data-ready={ready} onClick={() => go(at + 1)}>
                    Дальше
                  </button>
                )}
                {done && (
                  <>
                    <button type="button" className={styles.main} onClick={addSparkNearWords}>
                      {FINALE.button}
                    </button>
                    <button type="button" className={styles.quiet} onClick={() => go(0)}>
                      {FINALE.again}
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      <nav className={styles.trail} aria-label="Точки">
        <svg className={styles.trailLine} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={TRAIL} vectorEffect="non-scaling-stroke" />
        </svg>
        {STEPS.map((item, index) => {
          const place = dotPlace(index);
          const isOpened = index < opened;
          const isNext = index === opened;
          return (
            <button
              key={item.title}
              type="button"
              className={styles.dot}
              style={{ left: `${place.x}%`, top: `${place.y}%` }}
              data-state={index === at ? "current" : isOpened ? "opened" : isNext ? "next" : "closed"}
              disabled={!isOpened && !isNext}
              aria-current={index === at ? "step" : undefined}
              aria-label={isOpened ? `Точка ${index + 1}: ${item.title}` : `Точка ${index + 1}`}
              onClick={() => go(index)}
            />
          );
        })}
      </nav>
    </main>
  );
}
