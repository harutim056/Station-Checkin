'use client'
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type CandidateStation = {
  name: string;
  line: string;
  distance: string;
  distanceMeters: number;
  lat: number;
  lon: number;
};

export type PointBreakdown = {
  basePoints: number;     // 100 | 30 | 0
  distanceKm: number;     // マイ駅からの距離(km)
  distanceBonus: number;  // 1kmごと5pt
  totalPoints: number;    // 合計獲得ポイント
};

type Props = {
  stations: CandidateStation[];
  getPointBreakdown: (station: CandidateStation) => PointBreakdown;
  onConfirm: (selectedStation: CandidateStation) => void;
  onCancel: () => void;
};

export default function CheckinConfirmModal({
  stations,
  getPointBreakdown,
  onConfirm,
  onCancel,
}: Props) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [stations]);

  const isOpen = stations.length > 0;
  const selectedStation = stations[selectedIndex];
  const breakdown = selectedStation
    ? getPointBreakdown(selectedStation)
    : { basePoints: 0, distanceKm: 0, distanceBonus: 0, totalPoints: 0 };

  return (
    <AnimatePresence>
      {isOpen && selectedStation && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="bg-white w-full max-w-lg rounded-3xl p-8 shadow-2xl text-center"
          >
            <p className="text-sky-600 font-bold text-lg mb-4">
              ここにチェックインしますか？
            </p>

            {/* 300m以内に複数の駅・路線がある場合のみselectを表示 */}
            {stations.length > 1 && (
              <div className="mb-5 text-left">
                <label
                  htmlFor="station-select"
                  className="block text-xs font-bold text-slate-500 mb-1.5"
                >
                  300m以内に{stations.length}件の候補があります（路線・駅を選択）
                </label>
                <select
                  id="station-select"
                  value={selectedIndex}
                  onChange={(e) => setSelectedIndex(Number(e.target.value))}
                  className="w-full p-3.5 bg-slate-50 border-2 border-slate-300 focus:border-sky-500 focus:outline-none rounded-xl text-base font-bold text-slate-800 cursor-pointer"
                >
                  {stations.map((st, idx) => {
                    const info = getPointBreakdown(st);
                    const label = info.totalPoints > 0 ? `+${info.totalPoints}pt` : "本日済";
                    return (
                      <option key={`${st.name}-${st.line}-${idx}`} value={idx}>
                        {st.name}駅（{st.line}）- {label}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* 選択中の駅（駅名標風の枠） */}
            <div className="border-4 border-slate-800 rounded-2xl p-6 mb-5 bg-slate-50">
              <div className="mb-2">
                {breakdown.basePoints === 100 && (
                  <span className="inline-block bg-amber-400 text-slate-950 text-xs font-black px-3 py-1 rounded-full">
                    NEW! 初訪問 +100pt
                  </span>
                )}
                {breakdown.basePoints === 30 && (
                  <span className="inline-block bg-sky-100 text-sky-700 text-xs font-bold px-3 py-1 rounded-full">
                    再訪問（別日） +30pt
                  </span>
                )}
                {breakdown.basePoints === 0 && (
                  <span className="inline-block bg-slate-200 text-slate-600 text-xs font-bold px-3 py-1 rounded-full">
                    本日チェックイン済み
                  </span>
                )}
              </div>

              <p className="text-sm font-bold text-slate-500 mb-1">
                {selectedStation.line}
              </p>
              <p className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight my-2">
                {selectedStation.name}
              </p>
              <p className="text-sm text-slate-600 font-medium">
                現在地からの距離: <span className="font-bold text-sky-600">{selectedStation.distance}</span>
              </p>

              {/* マイ駅距離ボーナスの内訳表示 */}
              {breakdown.basePoints > 0 && breakdown.distanceBonus > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-200 text-xs font-bold text-emerald-600">
                  🚃 マイ駅から {breakdown.distanceKm.toFixed(1)}km ボーナス（+{breakdown.distanceBonus}pt）
                </div>
              )}
            </div>

            <div className="space-y-3">
              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={breakdown.totalPoints === 0}
                onClick={() => onConfirm(selectedStation)}
                className="w-full py-4 bg-sky-500 hover:bg-sky-600 disabled:bg-slate-300 text-white font-extrabold text-xl rounded-2xl shadow-lg cursor-pointer disabled:cursor-not-allowed"
              >
                {breakdown.totalPoints > 0
                  ? `チェックインする！（+${breakdown.totalPoints}pt）`
                  : "本日はチェックイン済みです"}
              </motion.button>
              <button
                onClick={onCancel}
                className="w-full py-3 text-slate-500 hover:text-slate-700 font-bold text-base cursor-pointer"
              >
                キャンセル
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
