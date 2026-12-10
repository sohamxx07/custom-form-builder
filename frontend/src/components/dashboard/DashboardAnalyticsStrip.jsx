import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ChevronRight, PieChart, TrendingUp } from 'lucide-react';

// Phase 1 CloudForms Chart Palette: Brand Teal, Secondary Blue, Success Emerald, Warning Amber, Muted Slate
const CHART_CATEGORY_COLORS = ['#45CDBB', '#6D9EFF', '#35C98A', '#E9B45B', '#9AA9BC'];

function shortenLabel(text, max = 14) {
  const s = String(text || 'Untitled');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function buildYTicks(maxVal) {
  const safeMax = Math.max(4, Math.ceil(maxVal / 4) * 4);
  const step = safeMax / 4;
  return [0, step, step * 2, step * 3, safeMax];
}

const DashboardAnalyticsStrip = ({ forms = [], loading = false, onViewAllForms }) => {
  const [overviewScope, setOverviewScope] = useState('all'); // 'all' | 'published'
  const [hoveredPointIdx, setHoveredPointIdx] = useState(null);
  const [hoveredSliceIdx, setHoveredSliceIdx] = useState(null);

  const totalResponses = useMemo(
    () => forms.reduce((sum, f) => sum + Number(f.responseCount || 0), 0),
    [forms]
  );

  const topForms = useMemo(() => {
    return [...forms]
      .sort((a, b) => {
        const diff = Number(b.responseCount || 0) - Number(a.responseCount || 0);
        if (diff !== 0) return diff;
        return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
      })
      .slice(0, 4);
  }, [forms]);

  const maxTopCount = useMemo(
    () => Math.max(1, ...topForms.map((f) => Number(f.responseCount || 0))),
    [topForms]
  );

  const chartForms = useMemo(() => {
    const scoped = forms.filter((f) =>
      overviewScope === 'published' ? f.status === 'published' : true
    );
    return [...scoped]
      .sort(
        (a, b) =>
          new Date(a.lastResponseAt || a.createdAt).getTime() -
          new Date(b.lastResponseAt || b.createdAt).getTime()
      )
      .slice(-7);
  }, [forms, overviewScope]);

  const scopedTotalResponses = useMemo(
    () => chartForms.reduce((sum, f) => sum + Number(f.responseCount || 0), 0),
    [chartForms]
  );

  const donutSlices = useMemo(() => {
    if (totalResponses <= 0) return [];
    const responded = [...forms]
      .filter((f) => Number(f.responseCount || 0) > 0)
      .sort((a, b) => Number(b.responseCount || 0) - Number(a.responseCount || 0));

    const topFour = responded.slice(0, 4);
    const othersCount = responded
      .slice(4)
      .reduce((sum, f) => sum + Number(f.responseCount || 0), 0);

    const items = topFour.map((f, idx) => ({
      id: f.id,
      label: f.title,
      count: Number(f.responseCount || 0),
      pct: Math.round((Number(f.responseCount || 0) / totalResponses) * 100),
      color: CHART_CATEGORY_COLORS[idx % CHART_CATEGORY_COLORS.length],
    }));

    if (othersCount > 0) {
      items.push({
        id: 'others',
        label: 'Other Forms',
        count: othersCount,
        pct: Math.max(1, Math.round((othersCount / totalResponses) * 100)),
        color: CHART_CATEGORY_COLORS[4],
      });
    }
    return items;
  }, [forms, totalResponses]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {[
          'lg:col-span-12 xl:col-span-5',
          'lg:col-span-6 xl:col-span-4',
          'lg:col-span-6 xl:col-span-3',
        ].map((spanClass, idx) => (
          <div
            key={idx}
            className={`${spanClass} bg-[#151F30] rounded-xl border border-[#29374A] p-5 animate-pulse space-y-4 h-64`}
          >
            <div className="h-4 w-36 bg-[#1B293B] rounded" />
            <div className="h-40 w-full bg-[#0B1220] rounded-lg border border-[#29374A]/60" />
          </div>
        ))}
      </div>
    );
  }

  const W = 440;
  const H = 195;
  const padL = 36;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxChartVal = Math.max(1, ...chartForms.map((f) => Number(f.responseCount || 0)));
  const yTicks = buildYTicks(maxChartVal);
  const yCeiling = yTicks[yTicks.length - 1];

  const chartPoints = chartForms.map((f, idx) => {
    const count = Number(f.responseCount || 0);
    const x =
      chartForms.length === 1
        ? padL + plotW / 2
        : padL + (idx / (chartForms.length - 1)) * plotW;
    const y = padT + plotH - (count / yCeiling) * plotH;
    return { id: f.id, title: f.title, status: f.status, count, x, y };
  });

  const polylinePath =
    chartPoints.length > 1
      ? chartPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';

  const areaPath =
    chartPoints.length > 1
      ? `${polylinePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${chartPoints[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <section
      aria-label="Analytics and Top Forms"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
    >
      {/* 1. Responses Overview Chart */}
      <div className="lg:col-span-12 xl:col-span-5 bg-[#151F30] rounded-xl border border-[#29374A] hover:border-[#3A4D66] p-5 transition-colors duration-micro flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#45CDBB]/12 text-[#45CDBB] border border-[#45CDBB]/25 flex items-center justify-center shrink-0">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-display font-semibold text-[#F4F7FB]">
                Responses Overview
              </h3>
              <p className="text-[11px] text-[#9AA9BC] truncate">
                Real submission volume across recent forms
              </p>
            </div>
          </div>
          {forms.length > 0 && (
            <div className="flex items-center bg-[#0B1220] border border-[#29374A] rounded-lg p-0.5 text-[11px] font-medium shrink-0">
              <button
                type="button"
                onClick={() => setOverviewScope('all')}
                className={`px-2.5 py-1 rounded-md transition-colors duration-micro cursor-pointer ${
                  overviewScope === 'all'
                    ? 'bg-[#1B293B] text-[#F4F7FB] border border-[#29374A]'
                    : 'text-[#9AA9BC] hover:text-[#F4F7FB] border border-transparent'
                }`}
              >
                All Forms
              </button>
              <button
                type="button"
                onClick={() => setOverviewScope('published')}
                className={`px-2.5 py-1 rounded-md transition-colors duration-micro cursor-pointer ${
                  overviewScope === 'published'
                    ? 'bg-[#1B293B] text-[#F4F7FB] border border-[#29374A]'
                    : 'text-[#9AA9BC] hover:text-[#F4F7FB] border border-transparent'
                }`}
              >
                Published
              </button>
            </div>
          )}
        </div>

        {chartForms.length === 0 || scopedTotalResponses === 0 ? (
          <div className="flex-1 min-h-[140px] rounded-xl bg-[#0B1220]/70 border border-dashed border-[#29374A] flex flex-col items-center justify-center text-center p-5 space-y-2 my-auto">
            <div className="h-9 w-9 rounded-lg bg-[#45CDBB]/12 text-[#45CDBB] border border-[#45CDBB]/25 flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
            <p className="text-xs font-semibold text-[#F4F7FB]">No response trend data yet</p>
            <p className="text-[11px] text-[#9AA9BC] max-w-xs leading-relaxed">
              {overviewScope === 'published'
                ? 'Published forms have zero submissions yet. Collect responses or switch to All Forms.'
                : 'Publish a form and collect submissions to visualize response volume here.'}
            </p>
          </div>
        ) : (
          <div className="relative flex-1 flex flex-col justify-end">
            {hoveredPointIdx !== null && chartPoints[hoveredPointIdx] && (
              <div className="mb-2 inline-flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg bg-[#1B293B] text-[#F4F7FB] border border-[#29374A] text-[11px]">
                <span className="font-semibold truncate flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#45CDBB] shrink-0" />
                  {chartPoints[hoveredPointIdx].title}
                </span>
                <span className="font-mono font-semibold text-[#45CDBB] shrink-0 tabular-nums">
                  {chartPoints[hoveredPointIdx].count}{' '}
                  {chartPoints[hoveredPointIdx].count === 1 ? 'response' : 'responses'}
                </span>
              </div>
            )}

            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-48 overflow-visible select-none"
              role="img"
              aria-label="Responses by form chart"
            >
              <defs>
                <linearGradient id="cfRespArea" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#45CDBB" stopOpacity="0.22" />
                  <stop offset="65%" stopColor="#6D9EFF" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#6D9EFF" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {yTicks.map((tick) => {
                const y = padT + plotH - (tick / yCeiling) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={W - padR}
                      y2={y}
                      stroke="#29374A"
                      strokeDasharray={tick === 0 ? '0' : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill="#9AA9BC"
                      fontWeight="500"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#cfRespArea)" />}

              {polylinePath && (
                <path
                  d={polylinePath}
                  fill="none"
                  stroke="#45CDBB"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {chartPoints.map((pt, idx) => {
                const isActive = hoveredPointIdx === idx;
                return (
                  <g
                    key={pt.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPointIdx(idx)}
                    onMouseLeave={() => setHoveredPointIdx(null)}
                  >
                    {isActive && (
                      <line
                        x1={pt.x}
                        y1={padT}
                        x2={pt.x}
                        y2={padT + plotH}
                        stroke="#6D9EFF"
                        strokeDasharray="3 3"
                        strokeWidth="1.25"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 4}
                      fill="#151F30"
                      stroke={isActive ? '#6D9EFF' : '#45CDBB'}
                      strokeWidth="2.25"
                    />
                    <text
                      x={pt.x}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill={isActive ? '#45CDBB' : '#9AA9BC'}
                      fontWeight={isActive ? '700' : '500'}
                    >
                      {shortenLabel(pt.title, chartForms.length > 4 ? 9 : 14)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* 2. Top Forms Progress Card */}
      <div className="lg:col-span-6 xl:col-span-4 bg-[#151F30] rounded-xl border border-[#29374A] hover:border-[#3A4D66] p-5 transition-colors duration-micro flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#6D9EFF]/12 text-[#6D9EFF] border border-[#6D9EFF]/25 flex items-center justify-center shrink-0">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-display font-semibold text-[#F4F7FB]">Top Forms</h3>
              <p className="text-[11px] text-[#9AA9BC]">Ranked by submissions</p>
            </div>
          </div>
          {onViewAllForms && (
            <button
              type="button"
              onClick={onViewAllForms}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#45CDBB] hover:text-[#5EE0CE] transition-colors duration-micro cursor-pointer shrink-0"
            >
              <span>View all</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {topForms.length === 0 ? (
          <div className="flex-1 min-h-[140px] rounded-xl bg-[#0B1220]/70 border border-dashed border-[#29374A] flex flex-col items-center justify-center text-center p-5 space-y-2 my-auto">
            <div className="h-9 w-9 rounded-lg bg-[#6D9EFF]/12 text-[#6D9EFF] border border-[#6D9EFF]/25 flex items-center justify-center">
              <BarChart3 className="h-4 w-4" />
            </div>
            <p className="text-xs font-semibold text-[#F4F7FB]">No forms created yet</p>
            <p className="text-[11px] text-[#9AA9BC] leading-relaxed">
              Your highest-performing forms will rank here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-3 my-auto">
            {topForms.map((f, idx) => {
              const count = Number(f.responseCount || 0);
              const pct = count > 0 ? Math.max(8, Math.round((count / maxTopCount) * 100)) : 0;
              const barColor = CHART_CATEGORY_COLORS[idx % CHART_CATEGORY_COLORS.length];
              return (
                <div
                  key={f.id}
                  className="p-2 -mx-2 rounded-lg hover:bg-[#1B293B]/60 transition-colors duration-micro space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-5 w-5 rounded-md text-[10px] font-mono font-bold flex items-center justify-center shrink-0 text-[#0B1220]"
                        style={{ backgroundColor: barColor }}
                      >
                        {idx + 1}
                      </span>
                      <Link
                        to={`/forms/${f.id}/responses`}
                        className="font-medium text-[#F4F7FB] hover:text-[#45CDBB] truncate transition-colors duration-micro"
                        title={f.title}
                      >
                        {f.title}
                      </Link>
                    </div>
                    <span className="text-[11px] font-medium text-[#9AA9BC] shrink-0 tabular-nums">
                      <strong className="text-[#F4F7FB] font-mono font-semibold">{count}</strong>{' '}
                      {count === 1 ? 'resp' : 'resps'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#0B1220] overflow-hidden border border-[#29374A]">
                    <div
                      className="h-full rounded-full transition-all duration-panel"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Response Summary Donut Card */}
      <div className="lg:col-span-6 xl:col-span-3 bg-[#151F30] rounded-xl border border-[#29374A] hover:border-[#3A4D66] p-5 transition-colors duration-micro flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#35C98A]/12 text-[#35C98A] border border-[#35C98A]/25 flex items-center justify-center shrink-0">
              <PieChart className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-display font-semibold text-[#F4F7FB]">
                Response Summary
              </h3>
              <p className="text-[11px] text-[#9AA9BC]">Share by form</p>
            </div>
          </div>
        </div>

        {totalResponses === 0 || donutSlices.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-4 space-y-2.5">
            <div className="relative h-28 w-28 flex items-center justify-center">
              <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#29374A"
                  strokeWidth="14"
                  strokeDasharray="6 4"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-mono font-bold text-[#F4F7FB]">0</span>
                <span className="text-[10px] font-medium text-[#9AA9BC]">Responses</span>
              </div>
            </div>
            <p className="text-[11px] text-[#9AA9BC] leading-snug max-w-[180px]">
              Share a live form link to see response distribution across forms.
            </p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row xl:flex-col items-center justify-between gap-4 my-auto">
            <div className="relative h-32 w-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#1B293B"
                  strokeWidth="15"
                />
                {donutSlices.map((slice, idx) => {
                  const segLen = (slice.count / totalResponses) * circumference;
                  const dashArray = `${segLen} ${circumference}`;
                  const dashOffset = -runningOffset;
                  runningOffset += segLen;
                  const isActive = hoveredSliceIdx === idx;
                  return (
                    <circle
                      key={slice.id}
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={isActive ? '17.5' : '15'}
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="butt"
                      opacity={hoveredSliceIdx === null || isActive ? 1 : 0.45}
                      className="transition-all duration-micro cursor-pointer"
                      onMouseEnter={() => setHoveredSliceIdx(idx)}
                      onMouseLeave={() => setHoveredSliceIdx(null)}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-mono font-bold text-[#F4F7FB] leading-none tabular-nums">
                  {hoveredSliceIdx !== null && donutSlices[hoveredSliceIdx]
                    ? `${donutSlices[hoveredSliceIdx].pct}%`
                    : totalResponses.toLocaleString()}
                </span>
                <span className="text-[10px] font-medium text-[#9AA9BC] mt-1">
                  {hoveredSliceIdx !== null && donutSlices[hoveredSliceIdx]
                    ? `${donutSlices[hoveredSliceIdx].count} resp`
                    : 'Responses'}
                </span>
              </div>
            </div>

            <div className="w-full space-y-1.5">
              {donutSlices.map((slice, idx) => {
                const isActive = hoveredSliceIdx === idx;
                return (
                  <div
                    key={slice.id}
                    onMouseEnter={() => setHoveredSliceIdx(idx)}
                    onMouseLeave={() => setHoveredSliceIdx(null)}
                    className={`flex items-center justify-between gap-2 px-2 py-1 rounded-md text-xs transition-colors duration-micro cursor-default ${
                      isActive ? 'bg-[#1B293B]' : 'hover:bg-[#1B293B]/60'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span
                        className={`font-medium truncate ${
                          isActive ? 'text-[#F4F7FB]' : 'text-[#9AA9BC]'
                        }`}
                        title={slice.label}
                      >
                        {slice.label}
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-[#F4F7FB] shrink-0 tabular-nums px-1.5 py-0.5 rounded bg-[#0B1220] border border-[#29374A]">
                      {slice.pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default DashboardAnalyticsStrip;
