'use client'
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type VisitedStation = {
  name: string;
  line: string;
  distance: string;
  checkedInAt: string;
  checkedInDate?: string; // YYYY-MM-DD形式
};

type Props = {
  visitedStations: VisitedStation[];
};

type StationSummary = {
  name: string;
  count: number;
  lastCheckedInLabel: string;
};

type LineGroup = {
  lineName: string;
  totalCheckins: number;
  stations: StationSummary[];
};

export default function StationHistoryView({ visitedStations }: Props) {
  const [selectedLineName, setSelectedLineName] = useState<string | null>(null);

  const lineGroupsMap = new Map<string, LineGroup>();
  visitedStations.forEach((record) => {
    if (!lineGroupsMap.has(record.line)) {
      lineGroupsMap.set(record.line, {
        lineName: record.line,
        totalCheckins: 0,
        stations: [],
      });
    }
    const group = lineGroupsMap.get(record.line)!;
    group.totalCheckins += 1;

    const existingStation = group.stations.find((s) => s.name === record.name);
    if (existingStation) {
      existingStation.count += 1;
    } else {
      const datePrefix = record.checkedInDate ? `${record.checkedInDate} ` : "";
      group.stations.push({
        name: record.name,
        count: 1,
        lastCheckedInLabel: `${datePrefix}${record.checkedInAt}`,
      });
    }
  });

  const lineGroups = Array.from(lineGroupsMap.values());
  const selectedLineGroup = lineGroups.find((g) => g.lineName === selectedLineName) || null;

  return (
    <div className="min-h-screen bg-white text-slate-900 pb-24">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-100 px-3 h-12 flex items-center justify-between">
        <div className="w-24">
          {selectedLineName && (
            <button
              type="button"
              onClick={() => setSelectedLineName(null)}
              className="flex items-center text-sky-600 hover:text-sky-700 font-semibold text-sm cursor-pointer py-1"
            >
              <span className="text-xl leading-none mr-0.5">‹</span>
              <span>路線一覧</span>
            </button>
          )}
        </div>

        <h2 className="font-bold text-base text-slate-800 truncate max-w-[55%] text-center">
          {selectedLineName ? selectedLineName : "チェックイン履歴"}
        </h2>

        <div className="w-24" />
      </header>

      <div className="relative overflow-x-hidden max-w-2xl mx-auto p-6">
        <AnimatePresence mode="popLayout" initial={false}>
          {!selectedLineGroup ? (
            <motion.div
              key="line-list"
              initial={{ x: "-30%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "-30%", opacity: 0 }}
              transition={{ type: "spring", stiffness: 350, damping: 32 }}
            >
              {lineGroups.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-400">
                  まだ履歴がありません
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-500 px-1 mb-2 font-bold">
                    訪問済み路線（{lineGroups.length}路線 / 計{visitedStations.length}回）
                  </p>
                  <div className="bg-slate-50 rounded-2xl overflow-hidden border border-slate-200 divide-y divide-slate-200">
                    {lineGroups.map((group) => (
                      <button
                        key={group.lineName}
                        type="button"
                        onClick={() => setSelectedLineName(group.lineName)}
                        className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-100 active:bg-slate-200/70 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
                          <span className="font-bold text-base text-slate-800 truncate">
                            {group.lineName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="text-sm text-slate-500 font-medium">
                            {group.stations.length}駅
                          </span>
                          <span className="text-slate-400 text-lg leading-none">›</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`station-list-${selectedLineGroup.lineName}`}
              initial={{ x: "100%", opacity: 1 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 1 }}
              transition={{ type: "spring", stiffness: 350, damping: 32 }}
            >
              <p className="text-xs text-slate-500 px-1 mb-2 font-bold">
                {selectedLineGroup.lineName} の訪問駅（{selectedLineGroup.stations.length}駅）
              </p>
              <div className="bg-slate-50 rounded-2xl overflow-hidden border border-slate-200 divide-y divide-slate-200">
                {selectedLineGroup.stations.map((st) => (
                  <div
                    key={st.name}
                    className="px-4 py-3.5 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-base text-slate-800">{st.name}駅</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        最終チェックイン: {st.lastCheckedInLabel}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-sky-700 bg-sky-100 px-2.5 py-1 rounded-full">
                      {st.count}回
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
