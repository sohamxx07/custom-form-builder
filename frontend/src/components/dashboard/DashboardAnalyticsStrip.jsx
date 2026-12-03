import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ChevronRight, TrendingUp } from 'lucide-react';

// Restrained corporate palette: Primary Blue, Deep Navy, Subtle Green, Slate, Soft Sky
const DONUT_COLORS = ['#2563EB', '#17243A', '#16A34A', '#64748B', '#93C5FD'];

function shortenLabel(text, max = 14) {
  const s = String(text || 'Untitled');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/**
 * Generates clean evenly-spaced integer Y-axis ticks for the SVG chart.
 */
function buildYTicks(maxVal) {
  const safeMax = Math.max(4, Math.ceil(maxVal / 4) * 4);
  const step = safeMax / 4;
  return [0, step, step * 2, step * 3, safeMax];
}

const DashboardAnalyticsStrip = ({ forms = [], loading = false, onViewAllForms }) => {
  const [overviewScope, setOverviewScope] = useState('all'); // 'all' | 'published'
  const [hoveredPointIdx, setHoveredPointIdx] = useState(null);

  const totalResponses = useMemo(
    () => forms.reduce((sum, f) => sum + Number(f.responseCount || 0), 0),
    [forms]
  );

  // Real sorted Top Forms (highest responseCount first, fallback to recent updated)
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

  // Real chart series across forms ordered chronologically by latest activity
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

  // Real donut slices across forms with > 0 responses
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
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));

    if (othersCount > 0) {
      items.push({
        id: 'others',
        label: 'Other Forms',
        count: othersCount,
        pct: Math.max(1, Math.round((othersCount / totalResponses) * 100)),
        color: DONUT_COLORS[4],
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
            className={`${spanClass} bg-white rounded-xl border border-slate-200 p-5 animate-pulse space-y-4 h-64`}
          >
            <div className="h-4 w-36 bg-slate-200 rounded" />
            <div className="h-40 w-full bg-slate-100 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  // SVG chart geometry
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

  // Donut geometry
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <section
      aria-label="Analytics and Top Forms"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
    >
      {/* 1. Responses Overview Chart */}
      <div className="lg:col-span-12 xl:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
              Responses Overview
            </h3>
            <p className="text-[11px] text-slate-500">
              Real submission volume across recent forms
            </p>
          </div>
          {forms.length > 0 && (
            <div className="flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 text-[11px] font-semibold shrink-0">
              <button
                type="button"
                onClick={() => setOverviewScope('all')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  overviewScope === 'all'
                    ? 'bg-white text-[#2563EB] shadow-2xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                All Forms
              </button>
              <button
                type="button"
                onClick={() => setOverviewScope('published')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  overviewScope === 'published'
                    ? 'bg-white text-[#2563EB] shadow-2xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Published
              </button>
            </div>
          )}
        </div>

        {chartForms.length === 0 || scopedTotalResponses === 0 ? (
          <div className="flex-1 min-h-[180px] rounded-lg bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-5 space-y-2">
            <div className="h-10 w-10 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-[#0F172A]">No response trend data yet</p>
            <p className="text-[11px] text-slate-500 max-w-xs">
              {overviewScope === 'published'
                ? 'Published forms have zero submissions yet. Collect responses or switch to All Forms.'
                : 'Publish a form and collect submissions to visualize response trends here.'}
            </p>
          </div>
        ) : (
          <div className="relative flex-1 flex flex-col justify-end">
            {hoveredPointIdx !== null && chartPoints[hoveredPointIdx] && (
              <div className="mb-1.5 inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                <span className="font-semibold text-[#0F172A] truncate">
                  {chartPoints[hoveredPointIdx].title}
                </span>
                <span className="font-bold text-[#2563EB] shrink-0">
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
                <linearGradient id="cfRespArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines & Y Labels */}
              {yTicks.map((tick) => {
                const y = padT + plotH - (tick / yCeiling) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={W - padR}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={tick === 0 ? '0' : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748B"
                      fontWeight="500"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Area Fill */}
              {areaPath && <path d={areaPath} fill="url(#cfRespArea)" />}

              {/* Line Stroke */}
              {polylinePath && (
                <path
                  d={polylinePath}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data Nodes & X-Axis Labels */}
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
                        stroke="#93C5FD"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 3.75}
                      fill="#FFFFFF"
                      stroke="#2563EB"
                      strokeWidth="2.25"
                    />
                    <text
                      x={pt.x}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill={isActive ? '#2563EB' : '#64748B'}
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
      <div className="lg:col-span-6 xl:col-span-4 bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">Top Forms</h3>
          {onViewAllForms && (
            <button
              type="button"
              onClick={onViewAllForms}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer"
            >
              <span>View all</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {topForms.length === 0 ? (
          <div className="flex-1 min-h-[170px] rounded-lg bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-5 space-y-1.5">
            <BarChart3 className="h-5 w-5 text-[#2563EB]" />
            <p className="text-xs font-semibold text-[#0F172A]">No forms created yet</p>
            <p className="text-[11px] text-slate-500">
              Your highest-performing forms will rank here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-4 my-auto">
            {topForms.map((f) => {
              const count = Number(f.responseCount || 0);
              const pct = count > 0 ? Math.max(8, Math.round((count / maxTopCount) * 100)) : 0;
              return (
                <div key={f.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <Link
                      to={`/forms/${f.id}/responses`}
                      className="font-semibold text-[#0F172A] hover:text-[#2563EB] truncate transition-colors"
                      title={f.title}
                    >
                      {f.title}
                    </Link>
                    <span className="text-[11px] font-medium text-slate-500 shrink-0">
                      <strong className="text-[#0F172A] font-semibold">{count}</strong>{' '}
                      {count === 1 ? 'response' : 'responses'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Response Summary Donut Card */}
      <div className="lg:col-span-6 xl:col-span-3 bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
            Response Summary
          </h3>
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
                  stroke="#CBD5E1"
                  strokeWidth="14"
                  strokeDasharray="6 4"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-[#0F172A]">0</span>
                <span className="text-[10px] font-medium text-slate-500">Responses</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug max-w-[180px]">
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
                  stroke="#F1F5F9"
                  strokeWidth="15"
                />
                {donutSlices.map((slice) => {
                  const segLen = (slice.count / totalResponses) * circumference;
                  const dashArray = `${segLen} ${circumference}`;
                  const dashOffset = -runningOffset;
                  runningOffset += segLen;
                  return (
                    <circle
                      key={slice.id}
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth="15"
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="butt"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-bold text-[#0F172A] leading-none">
                  {totalResponses.toLocaleString()}
                </span>
                <span className="text-[10px] font-medium text-slate-500 mt-1">
                  Responses
                </span>
              </div>
            </div>

            <div className="w-full space-y-2">
              {donutSlices.map((slice) => (
                <div key={slice.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="text-slate-600 font-medium truncate" title={slice.label}>
                      {slice.label}
                    </span>
                  </span>
                  <span className="font-semibold text-[#0F172A] shrink-0">{slice.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default DashboardAnalyticsStrip;
