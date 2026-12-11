import React, { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ChevronRight, PieChart, TrendingUp } from 'lucide-react';

// CloudRegex-aligned CloudForms Chart Palette: Primary Indigo, Sky Blue, Success Emerald, Warning Amber, Slate
const CHART_CATEGORY_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#64748B'];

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
  const uid = useId().replace(/:/g, '');
  const gradientId = `cfRespArea-${uid}`;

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
            className={`${spanClass} bg-white rounded-2xl border border-[#E2E8F0] p-5 animate-pulse space-y-4 h-72`}
          >
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-[#EEF2FF]" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-32 bg-[#F1F5F9] rounded" />
                <div className="h-2.5 w-24 bg-[#F8FAFC] rounded" />
              </div>
            </div>
            <div className="h-44 w-full bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]/70" />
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

  const activePoint =
    hoveredPointIdx !== null && chartPoints[hoveredPointIdx] ? chartPoints[hoveredPointIdx] : null;
  const activeSlice =
    hoveredSliceIdx !== null && donutSlices[hoveredSliceIdx] ? donutSlices[hoveredSliceIdx] : null;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <section
      aria-label="Analytics and Top Forms"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
    >
      {/* 1. Responses Overview Chart */}
      <div className="cf-card-interactive cf-shadow-soft lg:col-span-12 xl:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/70 flex items-center justify-center shrink-0">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-display font-bold text-[#0F172A] tracking-tight">
                Responses Overview
              </h3>
              <p className="text-[11px] text-[#64748B] truncate">
                Real submission volume across recent forms
              </p>
            </div>
          </div>

          {forms.length > 0 && (
            <div
              role="group"
              aria-label="Chart scope"
              className="flex items-center bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-0.5 text-[11px] font-semibold shrink-0"
            >
              <button
                type="button"
                onClick={() => {
                  setOverviewScope('all');
                  setHoveredPointIdx(null);
                }}
                aria-pressed={overviewScope === 'all'}
                className={`px-2.5 py-1 rounded-md transition-all duration-micro cursor-pointer ${
                  overviewScope === 'all'
                    ? 'bg-white text-[#0F172A] shadow-2xs border border-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
                }`}
              >
                All Forms
              </button>
              <button
                type="button"
                onClick={() => {
                  setOverviewScope('published');
                  setHoveredPointIdx(null);
                }}
                aria-pressed={overviewScope === 'published'}
                className={`px-2.5 py-1 rounded-md transition-all duration-micro cursor-pointer ${
                  overviewScope === 'published'
                    ? 'bg-white text-[#0F172A] shadow-2xs border border-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0F172A] border border-transparent'
                }`}
              >
                Published
              </button>
            </div>
          )}
        </div>

        {chartForms.length === 0 || scopedTotalResponses === 0 ? (
          <div className="flex-1 min-h-[170px] rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] flex flex-col items-center justify-center text-center p-5 space-y-2 my-auto">
            <div className="h-10 w-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/60 flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
            <p className="text-xs font-semibold text-[#0F172A]">No response trend data yet</p>
            <p className="text-[11px] text-[#64748B] max-w-xs leading-relaxed">
              {overviewScope === 'published'
                ? 'Published forms have zero submissions yet. Collect responses or switch to All Forms.'
                : 'Publish a form and collect submissions to visualize response volume here.'}
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-[#F8FAFC]/80 border border-[#E2E8F0]/90 p-3 flex-1 flex flex-col justify-between">
            {/* Fixed-height Tooltip / Summary Strip (prevents layout shift) */}
            <div className="min-h-[30px] mb-1.5 flex items-center justify-between gap-3 px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] text-[11px] transition-colors duration-micro">
              {activePoint ? (
                <>
                  <span className="font-semibold text-[#0F172A] truncate flex items-center gap-1.5 min-w-0">
                    <span className="h-2 w-2 rounded-full bg-[#4F46E5] shrink-0" />
                    <span className="truncate">{activePoint.title}</span>
                  </span>
                  <span className="font-mono font-semibold text-[#4F46E5] shrink-0 tabular-nums">
                    {activePoint.count} {activePoint.count === 1 ? 'response' : 'responses'}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[#64748B] font-medium truncate">
                    {overviewScope === 'published' ? 'Published forms' : 'All recent forms'} ({chartForms.length})
                  </span>
                  <span className="font-mono font-semibold text-[#0F172A] shrink-0 tabular-nums">
                    {scopedTotalResponses.toLocaleString()} total
                  </span>
                </>
              )}
            </div>

            <svg
              key={overviewScope}
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-44 overflow-visible select-none"
              role="img"
              aria-label="Responses by form chart"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.22" />
                  <stop offset="70%" stopColor="#4F46E5" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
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

              {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

              {polylinePath && (
                <path
                  d={polylinePath}
                  fill="none"
                  stroke="#4F46E5"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="cf-line-reveal"
                />
              )}

              {chartPoints.map((pt, idx) => {
                const isActive = hoveredPointIdx === idx;
                return (
                  <g
                    key={pt.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.title}: ${pt.count} ${pt.count === 1 ? 'response' : 'responses'}`}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setHoveredPointIdx(idx)}
                    onMouseLeave={() => setHoveredPointIdx(null)}
                    onFocus={() => setHoveredPointIdx(idx)}
                    onBlur={() => setHoveredPointIdx(null)}
                    onClick={() => setHoveredPointIdx((curr) => (curr === idx ? null : idx))}
                  >
                    {isActive && (
                      <>
                        <line
                          x1={pt.x}
                          y1={padT}
                          x2={pt.x}
                          y2={padT + plotH}
                          stroke="#4F46E5"
                          strokeDasharray="3 3"
                          strokeWidth="1.25"
                          opacity="0.55"
                        />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={10}
                          fill="#4F46E5"
                          opacity="0.14"
                        />
                      </>
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 4}
                      fill="#FFFFFF"
                      stroke={isActive ? '#4F46E5' : '#6366F1'}
                      strokeWidth={isActive ? '2.75' : '2.25'}
                      className="transition-all duration-micro"
                    />
                    <text
                      x={pt.x}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill={isActive ? '#4F46E5' : '#64748B'}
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
      <div className="cf-card-interactive cf-shadow-soft lg:col-span-6 xl:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/70 flex items-center justify-center shrink-0">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-display font-bold text-[#0F172A] tracking-tight">
                Top Forms
              </h3>
              <p className="text-[11px] text-[#64748B] truncate">Ranked by submissions</p>
            </div>
          </div>
          {onViewAllForms && (
            <button
              type="button"
              onClick={onViewAllForms}
              className="group/view inline-flex items-center gap-0.5 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] transition-colors duration-micro cursor-pointer shrink-0"
            >
              <span>View all</span>
              <ChevronRight className="h-3.5 w-3.5 transition-transform duration-micro group-hover/view:translate-x-0.5" />
            </button>
          )}
        </div>

        {topForms.length === 0 ? (
          <div className="flex-1 min-h-[170px] rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] flex flex-col items-center justify-center text-center p-5 space-y-2 my-auto">
            <div className="h-10 w-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/60 flex items-center justify-center">
              <BarChart3 className="h-4 w-4" />
            </div>
            <p className="text-xs font-semibold text-[#0F172A]">No forms created yet</p>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Your highest-performing forms will rank here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-2 my-auto">
            {topForms.map((f, idx) => {
              const count = Number(f.responseCount || 0);
              const pct = count > 0 ? Math.max(8, Math.round((count / maxTopCount) * 100)) : 0;
              const barColor = CHART_CATEGORY_COLORS[idx % CHART_CATEGORY_COLORS.length];
              return (
                <Link
                  key={f.id}
                  to={`/forms/${f.id}/responses`}
                  className="group/row block p-2.5 -mx-2 rounded-xl border border-transparent hover:border-[#E2E8F0] hover:bg-[#F8FAFC] transition-all duration-micro space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-5 w-5 rounded-md text-[10px] font-mono font-bold flex items-center justify-center shrink-0 text-white shadow-2xs"
                        style={{ backgroundColor: barColor }}
                      >
                        {idx + 1}
                      </span>
                      <span
                        className="font-semibold text-[#0F172A] group-hover/row:text-[#4F46E5] truncate transition-colors duration-micro"
                        title={f.title}
                      >
                        {f.title}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#64748B] shrink-0 tabular-nums">
                      <strong className="text-[#0F172A] font-mono font-semibold">{count}</strong>{' '}
                      {count === 1 ? 'resp' : 'resps'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden border border-[#E2E8F0]/70">
                    <div
                      className="h-full rounded-full cf-bar-reveal"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: barColor,
                        animationDelay: `${idx * 60}ms`,
                      }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Response Summary Donut Card */}
      <div className="cf-card-interactive cf-shadow-soft lg:col-span-6 xl:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#ECFDF5] text-[#10B981] border border-[#A7F3D0]/70 flex items-center justify-center shrink-0">
              <PieChart className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-display font-bold text-[#0F172A] tracking-tight">
                Response Summary
              </h3>
              <p className="text-[11px] text-[#64748B] truncate">Share by form</p>
            </div>
          </div>
        </div>

        {totalResponses === 0 || donutSlices.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-5 space-y-2.5">
            <div className="relative h-28 w-28 flex items-center justify-center">
              <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="14"
                  strokeDasharray="6 4"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-mono font-bold text-[#0F172A] tabular-nums">0</span>
                <span className="text-[10px] font-medium text-[#64748B]">Responses</span>
              </div>
            </div>
            <p className="text-[11px] text-[#64748B] leading-snug max-w-[190px]">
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
                      strokeWidth={isActive ? '18.5' : '15'}
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="butt"
                      opacity={hoveredSliceIdx === null || isActive ? 1 : 0.38}
                      className="transition-all duration-micro cursor-pointer"
                      onMouseEnter={() => setHoveredSliceIdx(idx)}
                      onMouseLeave={() => setHoveredSliceIdx(null)}
                      onClick={() => setHoveredSliceIdx((curr) => (curr === idx ? null : idx))}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-3 text-center">
                <span className="text-lg font-mono font-bold text-[#0F172A] leading-none tabular-nums transition-opacity duration-micro">
                  {activeSlice ? `${activeSlice.pct}%` : totalResponses.toLocaleString()}
                </span>
                <span className="text-[10px] font-medium text-[#64748B] mt-1 truncate max-w-[74px]">
                  {activeSlice ? `${activeSlice.count} resp` : 'Responses'}
                </span>
              </div>
            </div>

            <div className="w-full space-y-1.5">
              {donutSlices.map((slice, idx) => {
                const isActive = hoveredSliceIdx === idx;
                return (
                  <button
                    key={slice.id}
                    type="button"
                    onMouseEnter={() => setHoveredSliceIdx(idx)}
                    onMouseLeave={() => setHoveredSliceIdx(null)}
                    onFocus={() => setHoveredSliceIdx(idx)}
                    onBlur={() => setHoveredSliceIdx(null)}
                    onClick={() => setHoveredSliceIdx((curr) => (curr === idx ? null : idx))}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors duration-micro cursor-pointer text-left ${
                      isActive
                        ? 'bg-[#EEF2FF] text-[#0F172A]'
                        : 'hover:bg-[#F8FAFC] text-[#64748B]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 transition-transform duration-micro"
                        style={{
                          backgroundColor: slice.color,
                          transform: isActive ? 'scale(1.2)' : 'scale(1)',
                        }}
                      />
                      <span
                        className={`font-medium truncate ${
                          isActive ? 'text-[#0F172A] font-semibold' : 'text-[#475569]'
                        }`}
                        title={slice.label}
                      >
                        {slice.label}
                      </span>
                    </span>
                    <span
                      className={`font-mono font-semibold shrink-0 tabular-nums px-1.5 py-0.5 rounded border ${
                        isActive
                          ? 'bg-white text-[#4F46E5] border-[#C7D2FE]'
                          : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0]'
                      }`}
                    >
                      {slice.pct}%
                    </span>
                  </button>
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
