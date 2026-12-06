'use client'
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  isSearching: boolean;
};

export default function SearchingOverlay({ isSearching }: Props) {
  return (
    <AnimatePresence>
      {isSearching && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-3xl p-8 shadow-2xl flex flex-col items-center text-center max-w-xs w-full"
          >
            {/* くるくる回るスピナー */}
            <div className="w-16 h-16 mb-5 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
                className="w-14 h-14 rounded-full border-4 border-slate-200 border-t-sky-500"
              />
            </div>

            <p className="text-lg font-extrabold text-slate-800 mb-1">
              最寄り駅を検索中...
            </p>
            <p className="text-xs text-slate-500 font-medium">
              現在地から300m以内の駅を探しています
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
