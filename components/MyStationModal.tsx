'use client'
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type MyStation = {
  name: string;
  line: string;
  lat: number;
  lon: number;
};

type Props = {
  isOpen: boolean;
  currentMyStation: MyStation | null;
  onSave: (station: MyStation) => void;
  onClose: () => void;
};

export default function MyStationModal({
  isOpen,
  currentMyStation,
  onSave,
  onClose,
}: Props) {
  const [candidates, setCandidates] = useState<MyStation[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFetchCurrentNearest = () => {
    setIsLoading(true);
    setError("");
    setCandidates([]);

    if (!navigator.geolocation) {
      setError("位置情報に対応していません");
      setIsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const url = `https://express.heartrails.com/api/json?method=getStations&x=${pos.coords.longitude}&y=${pos.coords.latitude}`;
          const res = await fetch(url);
          const data = await res.json();
          const list = data.response?.station;

          if (!Array.isArray(list) || list.length === 0) {
            setError("近くに駅が見つかりませんでした");
            return;
          }

          const mapped: MyStation[] = list.map(
            (st: { name: string; line: string; x: number; y: number }) => ({
              name: st.name,
              line: st.line,
              lon: Number(st.x),
              lat: Number(st.y),
            })
          );
          setCandidates(mapped);
          setSelectedIndex(0);
        } catch {
          setError("駅データの取得に失敗しました");
        } finally {
          setIsLoading(false);
        }
      },
      () => {
        setError("位置情報の取得に失敗しました");
        setIsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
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
            className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl text-center"
          >
            <h3 className="text-xl font-black text-slate-800 mb-1">マイ駅の設定</h3>
            <p className="text-xs text-slate-500 mb-5">
              マイ駅からの距離に応じて <strong className="text-sky-600">1kmごとに +5pt</strong> 加算されます
            </p>

            {currentMyStation && (
              <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-left">
                <span className="text-[11px] font-bold text-amber-700 block">現在のマイ駅</span>
                <span className="text-base font-extrabold text-slate-800">
                  {currentMyStation.name}駅（{currentMyStation.line}）
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleFetchCurrentNearest}
              disabled={isLoading}
              className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-sm transition cursor-pointer disabled:bg-slate-300 mb-4"
            >
              {isLoading ? "現在地の最寄り駅を検索中..." : "現在地から最寄り駅を取得する"}
            </button>

            {error && (
              <p className="text-xs text-red-600 font-medium mb-4">{error}</p>
            )}

            {candidates.length > 0 && (
              <div className="mb-5 text-left space-y-3">
                <label className="block text-xs font-bold text-slate-500">
                  登録する駅を選択してください
                </label>
                <select
                  value={selectedIndex}
                  onChange={(e) => setSelectedIndex(Number(e.target.value))}
                  className="w-full p-3 bg-slate-50 border-2 border-slate-300 rounded-xl font-bold text-slate-800 text-sm"
                >
                  {candidates.map((st, idx) => (
                    <option key={`${st.name}-${st.line}-${idx}`} value={idx}>
                      {st.name}駅（{st.line}）
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    onSave(candidates[selectedIndex]);
                    setCandidates([]);
                    onClose();
                  }}
                  className="w-full py-3.5 bg-sky-500 hover:bg-sky-600 text-white font-extrabold rounded-xl shadow cursor-pointer"
                >
                  この駅をマイ駅に登録する
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setCandidates([]);
                onClose();
              }}
              className="w-full py-2.5 text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer"
            >
              閉じる
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
