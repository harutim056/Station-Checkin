'use client'
import { motion, AnimatePresence } from "framer-motion";

export type CheckinSuccessInfo = {
  stationName: string;
  points: number;
  isFirstVisit: boolean;
};

type Props = {
  successInfo: CheckinSuccessInfo | null;
};

export default function CheckinSuccessOverlay({ successInfo }: Props) {
  return (
    <AnimatePresence>
      {successInfo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 pointer-events-none"
        >
          <motion.div
            initial={{ scale: 0.7, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0, y: -15 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl flex flex-col items-center text-center max-w-sm w-full border-2 border-emerald-100"
          >
            {/* アニメーション付き✅マーク */}
            <div className="w-24 h-24 rounded-full bg-emerald-50 flex items-center justify-center mb-5 relative">
              <motion.div
                initial={{ scale: 0.8, opacity: 0.8 }}
                animate={{ scale: 1.4, opacity: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="absolute inset-0 rounded-full border-4 border-emerald-400"
              />

              <svg
                className="w-16 h-16 text-emerald-500 block"
                viewBox="0 0 52 52"
                fill="none"
              >
                <motion.circle
                  cx="26"
                  cy="26"
                  r="22"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  transform="rotate(-90 26 26)"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                />
                <motion.path
                  d="M15.5 26.5 L22.5 33.5 L36.5 19.5"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.3, delay: 0.25, ease: "easeOut" }}
                />
              </svg>
            </div>

            {successInfo.isFirstVisit && (
              <span className="bg-amber-400 text-slate-950 text-xs font-black px-3 py-0.5 rounded-full mb-2">
                NEW! 初訪問
              </span>
            )}

            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-2xl font-black text-slate-800 mb-1"
            >
              チェックインしました！
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-base font-bold text-emerald-600"
            >
              {successInfo.stationName}駅（+{successInfo.points}pt）
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
