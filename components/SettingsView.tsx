'use client'
import { useState } from "react";
import { MyStation } from "./MyStationModal";

type Props = {
  myStation: MyStation | null;
  historyCount: number;
  totalPoint: number;
  onOpenMyStationModal: () => void;
  onClearMyStation: () => void;
  onResetHistoryOnly: () => void;
  onResetAllData: () => void;
  onDummyCheckinByCoords: (lat: number, lon: number) => void;
  onDummyCheckinByStationName: (stationName: string) => Promise<void>;
};

const PRESET_LOCATIONS = [
  { label: "京都駅（JR・地下鉄・近鉄）", lat: 34.985849, lon: 135.758767 },
  { label: "大阪駅（梅田エリア複数線）", lat: 34.702485, lon: 135.495951 },
  { label: "東京駅（新幹線・在来線・丸ノ内）", lat: 35.681236, lon: 139.767125 },
  { label: "新宿駅（巨大ターミナル）", lat: 35.689607, lon: 139.700571 },
  { label: "博多駅", lat: 33.589728, lon: 130.420727 },
  { label: "札幌駅", lat: 43.068661, lon: 141.350755 },
];

export default function SettingsView({
  myStation,
  historyCount,
  totalPoint,
  onOpenMyStationModal,
  onClearMyStation,
  onResetHistoryOnly,
  onResetAllData,
  onDummyCheckinByCoords,
  onDummyCheckinByStationName,
}: Props) {
  const [customStationName, setCustomStationName] = useState("");
  const [dummyError, setDummyError] = useState("");

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customStationName.trim()) return;
    setDummyError("");
    try {
      await onDummyCheckinByStationName(customStationName.trim());
    } catch (err) {
      setDummyError(err instanceof Error ? err.message : "駅の検索に失敗しました");
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 pb-24">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-100 px-4 h-12 flex items-center justify-center">
        <h2 className="font-bold text-base text-slate-800">設定</h2>
      </header>

      <main className="max-w-2xl mx-auto p-6 space-y-8">
        {/* 1. マイ駅設定セクション */}
        <div>
          <p className="text-xs font-bold text-slate-500 px-1 mb-2">
            マイ駅（ホーム駅）設定
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 mb-0.5">登録中のマイ駅</p>
                {myStation ? (
                  <>
                    <p className="font-extrabold text-lg text-slate-800">
                      {myStation.name}駅
                    </p>
                    <p className="text-xs text-slate-500">{myStation.line}</p>
                  </>
                ) : (
                  <p className="font-bold text-sm text-slate-500">未設定</p>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenMyStationModal}
                className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer transition"
              >
                {myStation ? "変更する" : "設定する"}
              </button>
            </div>

            <p className="text-xs text-slate-500 border-t border-slate-200 pt-3 leading-relaxed">
              ※プライバシー保護のため、マイ駅の駅名はトップ画面やチェックイン確認画面には表示されません。チェックイン時にマイ駅からの直線距離に応じて <strong>1kmごとに +5pt</strong> が自動加算されます。
            </p>

            {myStation && (
              <button
                type="button"
                onClick={onClearMyStation}
                className="text-xs text-red-500 hover:text-red-600 font-bold cursor-pointer"
              >
                マイ駅の登録を解除する
              </button>
            )}
          </div>
        </div>

        {/* 2. ダミーチェックイン（現在地偽装テスト）セクション */}
        <div>
          <p className="text-xs font-bold text-amber-600 px-1 mb-2">
            🧪 実験用：ダミーチェックイン（現在地偽装）
          </p>
          <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-4 space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              自宅にいながら指定した駅のGPS座標にワープして、チェックイン確認モーダル・距離ボーナス・パタパタ演出をテストできます。
            </p>

            {/* 主要駅のワンタッププリセット */}
            <div>
              <p className="text-[11px] font-bold text-slate-500 mb-2">主要駅プリセット</p>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_LOCATIONS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onDummyCheckinByCoords(preset.lat, preset.lon)}
                    className="p-2.5 bg-white hover:bg-amber-100/60 border border-amber-200 rounded-xl text-left text-xs font-bold text-slate-800 transition cursor-pointer truncate"
                  >
                    📍 {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 任意の駅名でワープ検索 */}
            <form onSubmit={handleCustomSubmit} className="pt-2 border-t border-amber-200/70">
              <label className="block text-[11px] font-bold text-slate-500 mb-1.5">
                好きな駅名で位置偽装テスト（「駅」は不要）
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customStationName}
                  onChange={(e) => setCustomStationName(e.target.value)}
                  placeholder="例: 嵐山 / 渋谷 / 横浜"
                  className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer shrink-0"
                >
                  偽装チェックイン
                </button>
              </div>
              {dummyError && (
                <p className="text-xs text-red-600 font-medium mt-1.5">{dummyError}</p>
              )}
            </form>
          </div>
        </div>

        {/* 3. データ削除・リセットセクション */}
        <div>
          <p className="text-xs font-bold text-slate-500 px-1 mb-2">
            データ管理（テスト・リセット）
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200">
            <div className="p-4 flex items-center justify-between">
              <div>
                <p className="font-bold text-sm text-slate-800">チェックイン履歴のみ削除</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  現在 {historyCount} 件（ポイントは残したまま同日制限を解除）
                </p>
              </div>
              <button
                type="button"
                disabled={historyCount === 0}
                onClick={() => {
                  if (window.confirm("チェックイン履歴のみを削除しますか？（ポイントは維持されます）")) {
                    onResetHistoryOnly();
                  }
                }}
                className="shrink-0 ml-3 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold text-xs rounded-xl cursor-pointer disabled:cursor-not-allowed"
              >
                履歴削除
              </button>
            </div>

            <div className="p-4 flex items-center justify-between">
              <div>
                <p className="font-bold text-sm text-red-600">履歴とポイントをすべて初期化</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  現在 {totalPoint} pt / {historyCount} 件をすべて0に戻します
                </p>
              </div>
              <button
                type="button"
                disabled={historyCount === 0 && totalPoint === 0}
                onClick={() => {
                  if (window.confirm("チェックイン履歴と累計ポイントをすべて削除して0に戻しますか？")) {
                    onResetAllData();
                  }
                }}
                className="shrink-0 ml-3 px-3.5 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-40 text-white font-bold text-xs rounded-xl cursor-pointer disabled:cursor-not-allowed"
              >
                全リセット
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
