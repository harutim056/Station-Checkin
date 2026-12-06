'use client'
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import CheckinConfirmModal, { CandidateStation, PointBreakdown } from "@/components/CheckinConfirmModal";
import CheckinSuccessOverlay, { CheckinSuccessInfo } from "@/components/CheckinSuccessOverlay";
import MyStationModal, { MyStation } from "@/components/MyStationModal";
import SearchingOverlay from "@/components/SearchingOverlay";
import SolariBoard from "@/components/SolariBoard";
import SettingsView from "@/components/SettingsView";
import StationHistoryView, { VisitedStation } from "@/components/StationHistoryView";

type TabType = "checkin" | "history" | "settings";

function parseDistanceToMeters(distanceStr: string): number {
  if (!distanceStr) return Infinity;
  const trimmed = distanceStr.trim().toLowerCase();
  if (trimmed.endsWith("km")) {
    return parseFloat(trimmed.replace("km", "")) * 1000;
  }
  if (trimmed.endsWith("m")) {
    return parseFloat(trimmed.replace("m", ""));
  }
  return Number(trimmed) || Infinity;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// 2点間の緯度・経度から直線距離（km）を計算（ハーバーサイン公式）
function calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // 地球の半径(km)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>("checkin");
  const [myStation, setMyStation] = useState<MyStation | null>(null);
  const [isMyStationModalOpen, setIsMyStationModalOpen] = useState(false);

  const [candidateStations, setCandidateStations] = useState<CandidateStation[]>([]);
  const [successInfo, setSuccessInfo] = useState<CheckinSuccessInfo | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [visitedStations, setVisitedStations] = useState<VisitedStation[]>([]);
  const [totalPoint, setTotalPoint] = useState(0);

  useEffect(() => {
    const savedStations = localStorage.getItem("visitedStations");
    const savedPoints = localStorage.getItem("totalPoint");
    const savedMyStation = localStorage.getItem("myStation");
    if (savedStations) setVisitedStations(JSON.parse(savedStations));
    if (savedPoints) setTotalPoint(Number(savedPoints));
    if (savedMyStation) setMyStation(JSON.parse(savedMyStation));
  }, []);

  const handleSaveMyStation = (station: MyStation) => {
    setMyStation(station);
    localStorage.setItem("myStation", JSON.stringify(station));
  };
  const handleClearMyStation = () => {
    setMyStation(null);
    localStorage.removeItem("myStation");
  };
  const handleResetHistoryOnly = () => {
    setVisitedStations([]);
    localStorage.removeItem("visitedStations");
  };

  // 履歴とポイントをすべて0に初期化
  const handleResetAllData = () => {
    setVisitedStations([]);
    setTotalPoint(0);
    localStorage.removeItem("visitedStations");
    localStorage.removeItem("totalPoint");
  };

  const getLocation = (): Promise<{ lat: number; lon: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("お使いのブラウザは位置情報に対応していません"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
          });
        },
        (err) => {
          reject(err);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  };

  // 基本ポイント＋マイ駅からの距離ボーナス（1kmごと+5pt）を計算
  const getPointBreakdown = (station: CandidateStation): PointBreakdown => {
    const today = getTodayDateString();
    const pastRecords = visitedStations.filter(
      (st) => st.name === station.name && st.line === station.line
    );

    const alreadyCheckedInToday = pastRecords.some((st) => st.checkedInDate === today);
    if (alreadyCheckedInToday) {
      return { basePoints: 0, distanceKm: 0, distanceBonus: 0, totalPoints: 0 };
    }

    const basePoints = pastRecords.length === 0 ? 100 : 30;

    let distanceKm = 0;
    let distanceBonus = 0;
    if (myStation) {
      distanceKm = calcDistanceKm(myStation.lat, myStation.lon, station.lat, station.lon);
      // 1kmごとに5pt加算（例: 3.8km → 3 * 5 = 15pt）
      distanceBonus = Math.floor(distanceKm) * 5;
    }

    return {
      basePoints,
      distanceKm,
      distanceBonus,
      totalPoints: basePoints + distanceBonus,
    };
  };

  const searchStationsByCoords = async (lat: number, lon: number) => {
    setIsSearching(true);
    setErrorMessage("");
    setCandidateStations([]);

    try {
      const url = `https://express.heartrails.com/api/json?method=getStations&x=${lon}&y=${lat}`;
      const res = await fetch(url);
      const data = await res.json();

      const rawStations = data.response?.station;
      if (!Array.isArray(rawStations) || rawStations.length === 0) {
        setErrorMessage("近くに駅が見つかりませんでした");
        return;
      }

      const nearbyStations: CandidateStation[] = rawStations
        .map((st: { name: string; line: string; distance: string; x: number; y: number }) => ({
          name: st.name,
          line: st.line,
          distance: st.distance,
          distanceMeters: parseDistanceToMeters(st.distance),
          lon: Number(st.x),
          lat: Number(st.y),
        }))
        .filter((st) => st.distanceMeters <= 300)
        .sort((a, b) => a.distanceMeters - b.distanceMeters);

      if (nearbyStations.length === 0) {
        const closest = rawStations[0];
        setErrorMessage(
          `300m以内に駅がありません（最寄りの${closest.name}駅まで約${closest.distance}）`
        );
        return;
      }

      setCandidateStations(nearbyStations);
    } catch (e) {
      setErrorMessage("駅データの取得に失敗しました");
      console.error(e);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchStation = async () => {
    setIsSearching(true);
    setErrorMessage("");
    try {
      const loc = await getLocation();
      await searchStationsByCoords(loc.lat, loc.lon);
    } catch (e) {
      setErrorMessage("位置情報の取得に失敗しました");
      setIsSearching(false);
      console.error(e);
    }
  };
  const handleDummyCheckinByCoords = async (lat: number, lon: number) => {
    setActiveTab("checkin");
    await searchStationsByCoords(lat, lon);
  };

  // ダミー用2：駅名から座標を検索してワープチェックイン
  const handleDummyCheckinByStationName = async (stationName: string) => {
    const cleanName = stationName.replace(/駅$/, "");
    const url = `https://express.heartrails.com/api/json?method=getStations&name={encodeURIComponent(cleanName)}`;
    const res = await fetch(url);
    const data = await res.json();
    const list = data.response?.station;

    if (!Array.isArray(list) || list.length === 0) {
      throw new Error(`「${cleanName}」に一致する駅が見つかりませんでした`);
    }

    const target = list[0];
    setActiveTab("checkin");
    await searchStationsByCoords(Number(target.y), Number(target.x));
  };

  const handleConfirmCheckin = (selectedStation: CandidateStation) => {
    const breakdown = getPointBreakdown(selectedStation);

    if (breakdown.totalPoints === 0) {
      setErrorMessage(`「${selectedStation.name}駅（${selectedStation.line}）」は本日すでにチェックイン済みです`);
      setCandidateStations([]);
      return;
    }

    const today = getTodayDateString();
    const newRecord: VisitedStation = {
      name: selectedStation.name,
      line: selectedStation.line,
      distance: selectedStation.distance,
      checkedInDate: today,
      checkedInAt: new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedStations = [newRecord, ...visitedStations];
    const updatedPoints = totalPoint + breakdown.totalPoints;

    setVisitedStations(updatedStations);
    setTotalPoint(updatedPoints);
    setCandidateStations([]);

    setSuccessInfo({
      stationName: selectedStation.name,
      points: breakdown.totalPoints,
      isFirstVisit: breakdown.basePoints === 100,
    });
    setTimeout(() => {
      setSuccessInfo(null);
    }, 1400);

    localStorage.setItem("visitedStations", JSON.stringify(updatedStations));
    localStorage.setItem("totalPoint", String(updatedPoints));
  };

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* タブ1：チェックイン画面 */}
      {activeTab === "checkin" && (
        <div className="pb-24">
          <header className="border-b border-slate-100 px-4 h-12 flex items-center justify-center">
            <h1 className="font-bold text-base text-slate-800">駅チェックイン</h1>
          </header>

          <main className="max-w-2xl mx-auto p-6 space-y-5">

            {/* パタパタポイント表示ボード */}
            <div className="bg-slate-100 p-6 rounded-2xl flex flex-col items-center justify-center shadow-sm border border-slate-200">
              <p className="text-xs font-bold text-slate-500 tracking-wider mb-3">TOTAL POINTS</p>
              <SolariBoard value={totalPoint} />
              <p className="text-sm text-slate-600 mt-3 font-medium">
                チェックイン回数: <span className="font-bold text-slate-900">{visitedStations.length}</span> 回
              </p>
            </div>

            {/* チェックイン検索ボタン */}
            <motion.button
              whileTap={{ scale: 0.98 }}
              className="w-full py-5 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xl rounded-2xl shadow-md transition disabled:bg-slate-300 cursor-pointer"
              onClick={handleSearchStation}
              disabled={isSearching}
            >
              ここにチェックイン！
            </motion.button>

            {/* エラーメッセージ */}
            {errorMessage && (
              <div className="p-4 bg-red-100 text-red-700 rounded-xl text-sm text-center font-medium">
                {errorMessage}
              </div>
            )}

            {/* 直前のチェックイン */}
            {visitedStations.length > 0 && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center text-sm">
                <div>
                  <span className="text-xs text-slate-400 block">直前のチェックイン</span>
                  <span className="font-bold text-slate-800">
                    {visitedStations[0].name}駅（{visitedStations[0].line}）
                  </span>
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  {visitedStations[0].checkedInDate} {visitedStations[0].checkedInAt}
                </span>
              </div>
            )}
          </main>
        </div>
      )}

            {/* タブ2：履歴画面 */}
            {activeTab === "history" && (
        <StationHistoryView visitedStations={visitedStations} />
      )}

      {/* タブ3：設定画面（マイ駅管理） */}
      {activeTab === "settings" && (
        <SettingsView
        myStation={myStation}
        historyCount={visitedStations.length}
        totalPoint={totalPoint}
        onOpenMyStationModal={() => setIsMyStationModalOpen(true)}
        onClearMyStation={handleClearMyStation}
        onResetHistoryOnly={handleResetHistoryOnly}
        onResetAllData={handleResetAllData}
        onDummyCheckinByCoords={handleDummyCheckinByCoords}
        onDummyCheckinByStationName={handleDummyCheckinByStationName}
        />
      )}

      {/* 画面下部固定のボトムタブバー（3タブ構成） */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/90 backdrop-blur-md border-t border-slate-200">
        <div className="max-w-2xl mx-auto grid grid-cols-3 h-16">
          <button
            type="button"
            onClick={() => setActiveTab("checkin")}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition ${
              activeTab === "checkin" ? "text-sky-600" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
            </svg>
            <span className="text-[11px] font-bold">チェックイン</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition ${
              activeTab === "history" ? "text-sky-600" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
            </svg>
            <span className="text-[11px] font-bold">履歴</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition ${
              activeTab === "settings" ? "text-sky-600" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
            <span className="text-[11px] font-bold">設定</span>
          </button>
        </div>
      </nav>

      {/* マイ駅設定モーダル */}
      <MyStationModal
        isOpen={isMyStationModalOpen}
        currentMyStation={myStation}
        onSave={handleSaveMyStation}
        onClose={() => setIsMyStationModalOpen(false)}
      />

      {/* 検索中全画面くるくるオーバーレイ */}
      <SearchingOverlay isSearching={isSearching} />

      {/* 確認モーダル */}
      <CheckinConfirmModal
        stations={candidateStations}
        getPointBreakdown={getPointBreakdown}
        onConfirm={handleConfirmCheckin}
        onCancel={() => setCandidateStations([])}
      />

      {/* 完了✅アニメーションオーバーレイ */}
      <CheckinSuccessOverlay successInfo={successInfo} />
    </div>
  );
}

