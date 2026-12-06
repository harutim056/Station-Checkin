'use client'
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";

type FlapDigitProps = {
  targetDigit: string;
  stopDelayMs: number;
  triggerCount: number;
};

function FlapDigit({ targetDigit, stopDelayMs, triggerCount }: FlapDigitProps) {
  const [current, setCurrent] = useState(targetDigit);
  const [previous, setPrevious] = useState(targetDigit);
  const [flipKey, setFlipKey] = useState(0);
  const currentRef = useRef(targetDigit);

  // 1回パタッとめくる関数
  const flipTo = (nextDigit: string) => {
    if (nextDigit === currentRef.current) return;
    setPrevious(currentRef.current);
    setCurrent(nextDigit);
    currentRef.current = nextDigit;
    setFlipKey((k) => k + 1);
  };

  useEffect(() => {
    // 初回マウント時は即座にセット
    if (triggerCount === 0) {
      setCurrent(targetDigit);
      setPrevious(targetDigit);
      currentRef.current = targetDigit;
      return;
    }

    // 65msごとに次の数字へ高速回転（0→1→2...と順番にめくれる）
    const interval = setInterval(() => {
      const nextNum = (Number(currentRef.current) + 1) % 10;
      flipTo(String(nextNum));
    }, 65);

    // 指定された時間（桁ごとにずらした時間）が来たら停止して正解の数字へ
    const timeout = setTimeout(() => {
      clearInterval(interval);
      flipTo(targetDigit);
    }, stopDelayMs);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [triggerCount, targetDigit, stopDelayMs]);

  return (
    <div
      className="relative w-12 h-16 sm:w-14 sm:h-20 bg-neutral-900 rounded-lg shadow-md select-none font-mono font-black text-4xl sm:text-5xl text-amber-400 border border-neutral-700"
      style={{ perspective: "600px" }}
    >
      {/* 背景の上半分（次の数字） */}
      <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden rounded-t-lg bg-neutral-800 flex items-end justify-center">
        <span className="translate-y-1/2 leading-none">{current}</span>
      </div>

      {/* 背景の下半分（前の数字） */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden rounded-b-lg bg-neutral-900 flex items-start justify-center">
        <span className="-translate-y-1/2 leading-none">{previous}</span>
      </div>

      {/* 倒れる上半分フラップ */}
      <motion.div
        key={`top-${flipKey}`}
        initial={{ rotateX: 0 }}
        animate={{ rotateX: -90 }}
        transition={{ duration: 0.04, ease: "easeIn" }}
        style={{ transformOrigin: "bottom" }}
        className="absolute inset-x-0 top-0 h-1/2 overflow-hidden rounded-t-lg bg-neutral-800 flex items-end justify-center backface-hidden z-10 border-b border-black/60"
      >
        <span className="translate-y-1/2 leading-none">{previous}</span>
      </motion.div>

      {/* 降りてくる下半分フラップ */}
      <motion.div
        key={`bottom-${flipKey}`}
        initial={{ rotateX: 90 }}
        animate={{ rotateX: 0 }}
        transition={{ duration: 0.04, delay: 0.03, ease: "easeOut" }}
        style={{ transformOrigin: "top" }}
        className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden rounded-b-lg bg-neutral-900 flex items-start justify-center backface-hidden z-20"
      >
        <span className="-translate-y-1/2 leading-none">{current}</span>
      </motion.div>

      {/* 真ん中のスリット＆留め具 */}
      <div className="absolute inset-x-0 top-1/2 h-[2px] bg-black z-30 -translate-y-1/2" />
      <div className="absolute left-0 top-1/2 w-1 h-2 bg-neutral-600 z-30 -translate-y-1/2 rounded-r-sm" />
      <div className="absolute right-0 top-1/2 w-1 h-2 bg-neutral-600 z-30 -translate-y-1/2 rounded-l-sm" />
    </div>
  );
}

export default function SolariBoard({ value }: { value: number }) {
  const [triggerCount, setTriggerCount] = useState(0);
  const prevValueRef = useRef(value);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      prevValueRef.current = value;
      return;
    }
    // ポイントが変化したらパタパタ演出を発火（初回localStorage復元時はスキップ）
    if (value !== prevValueRef.current) {
      if (prevValueRef.current !== 0 || value > 0) {
        setTriggerCount((c) => c + 1);
      }
      prevValueRef.current = value;
    }
  }, [value]);

  const digits = String(value).padStart(5, "0").split("");

  return (
    <div className="inline-flex items-center gap-1.5 bg-neutral-950 p-3 rounded-xl border-2 border-neutral-800 shadow-inner">
      {digits.map((d, idx) => (
        <FlapDigit
          key={idx}
          targetDigit={d}
          // 左の桁（idx=0）は800msで止まり、右へ行くほど300msずつ遅れて最後の桁（idx=4）がちょうど2000ms(2秒)で止まる
          stopDelayMs={800 + idx * 300}
          triggerCount={triggerCount}
        />
      ))}
      <span className="text-amber-400 font-bold text-lg ml-1 self-end pb-1">PT</span>
    </div>
  );
}
