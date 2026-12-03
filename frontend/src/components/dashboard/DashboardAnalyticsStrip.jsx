import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ChevronRight, PieChart, TrendingUp } from 'lucide-react';

// Signature CloudForms Chart Palette: Electric Indigo, Aurora Cyan, Teal, Violet, Midnight Blue
const CHART_CATEGORY_COLORS = ['#635BDB', '#20B8C5', '#0D9488', '#7C3AED', '#14213D'];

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
            className={`${spanClass} bg-white rounded-xl border border-[#E3E7F0] p-5 animate-pulse space-y-4 h-64`}
          >
            <div className="h-4 w-36 bg-[#E3E7F0] rounded" />
            <div className="h-40 w-full bg-[#F5F6FA] rounded-lg" />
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
      <div className="lg:col-span-12 xl:col-span-5 bg-white rounded-xl border border-[#E3E7F0] border-t-[3px] border-t-[#635BDB] p-5 shadow-card hover:shadow-card-hover transition-all duration-150 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#EEEAFE] text-[#635BDB] border border-[#DDD5FA] flex items-center justify-center shrink-0">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#172033]">
                Responses Overview
              </h3>
              <p className="text-[11px] text-[#68738A] truncate">
                Real submission volume across recent forms
              </p>
            </div>
          </div>
          {forms.length > 0 && (
            <div className="flex items-center bg-[#F5F6FA] border border-[#E3E7F0] rounded-lg p-0.5 text-[11px] font-semibold shrink-0">
              <button
                type="button"
                onClick={() => setOverviewScope('all')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  overviewScope === 'all'
                    ? 'bg-white text-[#635BDB] shadow-2xs'
                    : 'text-[#68738A] hover:text-[#172033]'
                }`}
              >
                All Forms
              </button>
              <button
                type="button"
                onClick={() => setOverviewScope('published')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  overviewScope === 'published'
                    ? 'bg-white text-[#635BDB] shadow-2xs'
                    : 'text-[#68738A] hover:text-[#172033]'
                }`}
              >
                Published
              </button>
            </div>
          )}
        </div>

        {chartForms.length === 0 || scopedTotalResponses === 0 ? (
          <div className="flex-1 min-h-[180px] rounded-lg bg-[#F5F6FA] border border-dashed border-[#DDD5FA] flex flex-col items-center justify-center text-center p-5 space-y-2">
            <div className="h-10 w-10 rounded-lg bg-[#EEEAFE] text-[#635BDB] flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-[#172033]">No response trend data yet</p>
            <p className="text-[11px] text-[#68738A] max-w-xs">
              {overviewScope === 'published'
                ? 'Published forms have zero submissions yet. Collect responses or switch to All Forms.'
                : 'Publish a form and collect submissions to visualize response trends here.'}
            </p>
          </div>
        ) : (
          <div className="relative flex-1 flex flex-col justify-end">
            {hoveredPointIdx !== null && chartPoints[hoveredPointIdx] && (
              <div className="mb-2 inline-flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg bg-[#14213D] text-white border border-white/10 shadow-sm text-[11px]">
                <span className="font-semibold truncate flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#20B8C5] shrink-0" />
                  {chartPoints[hoveredPointIdx].title}
                </span>
                <span className="font-bold text-[#20B8C5] shrink-0 tabular-nums">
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
                  <stop offset="0%" stopColor="#635BDB" stopOpacity="0.22" />
                  <stop offset="65%" stopColor="#20B8C5" stopOpacity="0.10" />
                  <stop offset="100%" stopColor="#20B8C5" stopOpacity="0.01" />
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
                      stroke="#E3E7F0"
                      strokeDasharray={tick === 0 ? '0' : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill="#68738A"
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
                  stroke="#635BDB"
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
                        stroke="#20B8C5"
                        strokeDasharray="3 3"
                        strokeWidth="1.25"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 4}
                      fill="#FFFFFF"
                      stroke={isActive ? '#20B8C5' : '#635BDB'}
                      strokeWidth="2.25"
                    />
                    <text
                      x={pt.x}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill={isActive ? '#635BDB' : '#68738A'}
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
      <div className="lg:col-span-6 xl:col-span-4 bg-white rounded-xl border border-[#E3E7F0] border-t-[3px] border-t-[#20B8C5] p-5 shadow-card hover:shadow-card-hover transition-all duration-150 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#E7F8FA] text-[#117A84] border border-[#B9ECEF] flex items-center justify-center shrink-0">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#172033]">Top Forms</h3>
              <p className="text-[11px] text-[#68738A]">Ranked by submissions</p>
            </div>
          </div>
          {onViewAllForms && (
            <button
              type="button"
              onClick={onViewAllForms}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#635BDB] hover:text-[#5249CC] transition-colors cursor-pointer shrink-0"
            >
              <span>View all</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {topForms.length === 0 ? (
          <div className="flex-1 min-h-[170px] rounded-lg bg-[#F5F6FA] border border-dashed border-[#DDD5FA] flex flex-col items-center justify-center text-center p-5 space-y-1.5">
            <BarChart3 className="h-5 w-5 text-[#635BDB]" />
            <p className="text-xs font-semibold text-[#172033]">No forms created yet</p>
            <p className="text-[11px] text-[#68738A]">
              Your highest-performing forms will rank here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5 my-auto">
            {topForms.map((f, idx) => {
              const count = Number(f.responseCount || 0);
              const pct = count > 0 ? Math.max(8, Math.round((count / maxTopCount) * 100)) : 0;
              const barColor = CHART_CATEGORY_COLORS[idx % CHART_CATEGORY_COLORS.length];
              return (
                <div
                  key={f.id}
                  className="p-2 -mx-2 rounded-lg hover:bg-[#F5F6FA] transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-5 w-5 rounded-md text-[10px] font-bold flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: barColor }}
                      >
                        {idx + 1}
                      </span>
                      <Link
                        to={`/forms/${f.id}/responses`}
                        className="font-semibold text-[#172033] hover:text-[#635BDB] truncate transition-colors"
                        title={f.title}
                      >
                        {f.title}
                      </Link>
                    </div>
                    <span className="text-[11px] font-medium text-[#68738A] shrink-0 tabular-nums">
                      <strong className="text-[#172033] font-semibold">{count}</strong>{' '}
                      {count === 1 ? 'resp' : 'resps'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F5F6FA] overflow-hidden border border-[#E3E7F0]/60">
                    <div
                      className="h-full rounded-full transition-all duration-500"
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
      <div className="lg:col-span-6 xl:col-span-3 bg-white rounded-xl border border-[#E3E7F0] border-t-[3px] border-t-[#7C3AED] p-5 shadow-card hover:shadow-card-hover transition-all duration-150 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#EEEAFE] text-[#7C3AED] border border-[#DDD5FA] flex items-center justify-center shrink-0">
              <PieChart className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#172033]">
                Response Summary
              </h3>
              <p className="text-[11px] text-[#68738A]">Share by form</p>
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
                  stroke="#E3E7F0"
                  strokeWidth="14"
                  strokeDasharray="6 4"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-[#172033]">0</span>
                <span className="text-[10px] font-medium text-[#68738A]">Responses</span>
              </div>
            </div>
            <p className="text-[11px] text-[#68738A] leading-snug max-w-[180px]">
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
                  stroke="#F5F6FA"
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
                      className="transition-all duration-150 cursor-pointer"
                      onMouseEnter={() => setHoveredSliceIdx(idx)}
                      onMouseLeave={() => setHoveredSliceIdx(null)}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-bold text-[#172033] leading-none tabular-nums">
                  {hoveredSliceIdx !== null && donutSlices[hoveredSliceIdx]
                    ? `${donutSlices[hoveredSliceIdx].pct}%`
                    : totalResponses.toLocaleString()}
                </span>
                <span className="text-[10px] font-medium text-[#68738A] mt-1">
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
                    className={`flex items-center justify-between gap-2 px-2 py-1 rounded-md text-xs transition-colors cursor-default ${
                      isActive ? 'bg-[#EEEAFE]/75' : 'hover:bg-[#F5F6FA]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span
                        className={`font-medium truncate ${
                          isActive ? 'text-[#172033]' : 'text-[#68738A]'
                        }`}
                        title={slice.label}
                      >
                        {slice.label}
                      </span>
                    </span>
                    <span className="font-semibold text-[#172033] shrink-0 tabular-nums px-1.5 py-0.5 rounded bg-[#F5F6FA]">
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
