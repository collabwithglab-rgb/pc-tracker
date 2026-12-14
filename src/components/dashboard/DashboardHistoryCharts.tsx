import React, { useMemo, useState } from 'react';
import { TrendingUp, PieChart } from 'lucide-react';
import {
  ComponentCategory,
  FinancialHistoryPoint,
  YearlyCashFlowPoint,
  CurrentRigCategorySlice,
} from '../../types';
import { useTranslation, getCategoryLabel } from '../../locales';
import { getBcp47 } from '../../locales/registry';

const CATEGORY_COLOR_VAR: Record<ComponentCategory, string> = {
  cpu: 'var(--cat-cpu)',
  gpu: 'var(--cat-gpu)',
  motherboard: 'var(--cat-motherboard)',
  ram: 'var(--cat-ram)',
  storage: 'var(--cat-storage)',
  psu: 'var(--cat-psu)',
  cooling: 'var(--cat-cooling)',
  case: 'var(--cat-case)',
  monitor: 'var(--cat-monitor)',
  peripherals: 'var(--cat-peripherals)',
  accessories: 'var(--cat-accessories)',
  other: 'var(--cat-other)',
};

function formatMonthLabel(monthKey: string, bcp47: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return monthKey;
  const dt = new Date(Date.UTC(y, m - 1, 15));
  return new Intl.DateTimeFormat(bcp47, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(dt);
}

function formatCompactAxisTick(value: number, symbol: string): string {
  if (value === 0) return `0 ${symbol}`;
  if (value >= 1000) {
    const k = value / 1000;
    const formatted = Number.isInteger(k) ? String(k) : k.toFixed(1);
    return `${formatted}k ${symbol}`;
  }
  return `${Math.round(value)} ${symbol}`;
}

function computeNiceAxisMax(rawMax: number): number {
  if (rawMax <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const normalized = rawMax / magnitude;
  let step = 1;
  if (normalized <= 1.2) step = 1.2;
  else if (normalized <= 1.5) step = 1.5;
  else if (normalized <= 2) step = 2;
  else if (normalized <= 3) step = 3;
  else if (normalized <= 4) step = 4;
  else if (normalized <= 5) step = 5;
  else if (normalized <= 6) step = 6;
  else if (normalized <= 8) step = 8;
  else step = 10;
  return step * magnitude;
}

interface DashboardStoryChartProps {
  historySeries: FinancialHistoryPoint[];
  yearlyCashFlow: YearlyCashFlowPoint[];
  variant: 'overview' | 'detailed';
  currencySymbol: string;
}

export const DashboardStoryChart: React.FC<DashboardStoryChartProps> = ({
  historySeries,
  yearlyCashFlow,
  variant,
  currencySymbol,
}) => {
  const { t, currentLocale, formatCurrency } = useTranslation();
  const [chartMode, setChartMode] = useState<'cumulative' | 'yearly'>('cumulative');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const bcp47 = getBcp47(currentLocale);
  const isDetailed = variant === 'detailed';
  const activeMode = isDetailed ? chartMode : 'cumulative';

  const rangeSpan = useMemo(() => {
    if (historySeries.length === 0) return null;
    const firstYr = historySeries[0].monthKey.slice(0, 4);
    const lastYr = historySeries[historySeries.length - 1].monthKey.slice(0, 4);
    return firstYr === lastYr ? firstYr : `${firstYr} → ${lastYr}`;
  }, [historySeries]);

  const latestPoint = historySeries.length > 0 ? historySeries[historySeries.length - 1] : null;

  // Pick evenly spaced X-axis label indices so labels never collide even with 24+ months
  const visibleXIndices = useMemo(() => {
    const n = historySeries.length;
    const set = new Set<number>();
    if (n === 0) return set;
    if (n <= 7) {
      for (let i = 0; i < n; i++) set.add(i);
      return set;
    }
    const targetTicks = 6;
    for (let k = 0; k < targetTicks; k++) {
      set.add(Math.round((k * (n - 1)) / (targetTicks - 1)));
    }
    return set;
  }, [historySeries]);

  const hasData = activeMode === 'cumulative' ? historySeries.length > 0 : yearlyCashFlow.length > 0;

  const renderCumulativeSvg = () => {
    const W = 740;
    const H = isDetailed ? 202 : 186;
    const padL = 56;
    const padR = 20;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const rawMax = Math.max(
      ...historySeries.map((p) => Math.max(p.cumulativePurchased, p.cumulativeNetCost, p.rigValueAtDate)),
      100
    );
    const maxY = computeNiceAxisMax(rawMax);
    const n = historySeries.length;
    const xAt = (i: number) => (n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW);
    const yAt = (v: number) => padT + plotH - (Math.max(0, v) / maxY) * plotH;

    const buildLinePath = (getter: (p: FinancialHistoryPoint) => number) => {
      if (n === 1) {
        const yVal = yAt(getter(historySeries[0])).toFixed(1);
        return `M ${padL} ${yVal} L ${(W - padR).toFixed(1)} ${yVal}`;
      }
      return historySeries
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(getter(p)).toFixed(1)}`)
        .join(' ');
    };

    const buildAreaPath = (getter: (p: FinancialHistoryPoint) => number) => {
      const base = (padT + plotH).toFixed(1);
      if (n === 1) {
        const yVal = yAt(getter(historySeries[0])).toFixed(1);
        return `M ${padL} ${yVal} L ${(W - padR).toFixed(1)} ${yVal} L ${(W - padR).toFixed(1)} ${base} L ${padL} ${base} Z`;
      }
      return `${buildLinePath(getter)} L ${xAt(n - 1).toFixed(1)} ${base} L ${xAt(0).toFixed(1)} ${base} Z`;
    };

    const yTicks = [0, maxY / 3, (maxY * 2) / 3, maxY];
    const colWidth = n > 1 ? plotW / (n - 1) : plotW;
    const hoveredPoint = hoveredIndex !== null ? historySeries[hoveredIndex] : null;
    const hoveredLeftPct =
      hoveredIndex !== null ? (n === 1 ? 50 : ((padL + (hoveredIndex / (n - 1)) * plotW) / W) * 100) : 50;

    return (
      <div
        className="dash-chart-svg-wrap"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="dash-chart-svg" role="img" aria-label={isDetailed ? t('dashboard_story_title_detailed') : t('dashboard_story_title')}>
          <defs>
            <linearGradient id={`dashGradNet-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`dashGradSpent-${variant}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-ruby)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--accent-ruby)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {yTicks.map((tick, idx) => {
            const ty = yAt(tick);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={ty}
                  x2={W - padR}
                  y2={ty}
                  stroke="rgba(255, 255, 255, 0.06)"
                  strokeDasharray={idx === 0 ? undefined : '3 4'}
                />
                <text
                  x={padL - 8}
                  y={ty + 3.5}
                  fill="var(--text-tertiary)"
                  fontSize="10.5"
                  fontFamily="var(--font-mono)"
                  textAnchor="end"
                >
                  {formatCompactAxisTick(tick, currencySymbol)}
                </text>
              </g>
            );
          })}

          {historySeries.map((p, i) =>
            p.hasUpgrade ? (
              <line
                key={`up-${p.monthKey}`}
                x1={xAt(i)}
                y1={padT}
                x2={xAt(i)}
                y2={padT + plotH}
                stroke="rgba(var(--accent-primary-rgb), 0.16)"
                strokeDasharray="2 3"
              />
            ) : null
          )}

          {hoveredIndex !== null && (
            <line
              x1={xAt(hoveredIndex)}
              y1={padT}
              x2={xAt(hoveredIndex)}
              y2={padT + plotH}
              stroke="rgba(255, 255, 255, 0.22)"
              strokeWidth="1"
            />
          )}

          <path d={buildAreaPath((p) => p.cumulativePurchased)} fill={`url(#dashGradSpent-${variant})`} />
          <path d={buildAreaPath((p) => p.cumulativeNetCost)} fill={`url(#dashGradNet-${variant})`} />

          <path
            d={buildLinePath((p) => p.cumulativePurchased)}
            fill="none"
            stroke="var(--accent-ruby)"
            strokeOpacity="0.72"
            strokeWidth="1.7"
            strokeDasharray="4 3"
          />

          {isDetailed && (
            <path
              d={buildLinePath((p) => p.rigValueAtDate)}
              fill="none"
              stroke="var(--accent-indigo)"
              strokeOpacity="0.88"
              strokeWidth="1.85"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          <path
            d={buildLinePath((p) => p.cumulativeNetCost)}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {historySeries.map((p, i) => {
            const cx = xAt(i);
            const isActive = hoveredIndex === i;
            return (
              <g
                key={p.monthKey}
                onMouseEnter={() => setHoveredIndex(i)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={Math.max(padL, cx - colWidth / 2)}
                  y={padT}
                  width={Math.max(16, colWidth)}
                  height={plotH}
                  fill="transparent"
                />
                {(n <= 12 || isActive || p.hasUpgrade || i === 0 || i === n - 1) && (
                  <>
                    <circle
                      cx={cx}
                      cy={yAt(p.cumulativePurchased)}
                      r={isActive ? 4.5 : 3}
                      fill="var(--accent-ruby)"
                      stroke="var(--bg-app)"
                      strokeWidth="1.5"
                    />
                    {isDetailed && (
                      <circle
                        cx={cx}
                        cy={yAt(p.rigValueAtDate)}
                        r={isActive ? 4.2 : 2.9}
                        fill="var(--accent-indigo)"
                        stroke="var(--bg-app)"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={yAt(p.cumulativeNetCost)}
                      r={isActive ? 5 : 3.6}
                      fill="var(--accent-primary)"
                      stroke="var(--bg-app)"
                      strokeWidth="1.5"
                    />
                  </>
                )}
                {visibleXIndices.has(i) && (
                  <text
                    x={cx}
                    y={H - 8}
                    fill={i === n - 1 || isActive ? 'var(--text-secondary)' : 'var(--text-tertiary)'}
                    fontSize="10.5"
                    fontFamily="var(--font-sans)"
                    textAnchor={i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'}
                  >
                    {formatMonthLabel(p.monthKey, bcp47)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hoveredPoint && (
          <div
            className="dash-chart-tooltip"
            style={{
              left: `${Math.min(76, Math.max(4, hoveredLeftPct - 12))}%`,
            }}
          >
            <div className="dash-chart-tooltip-head">
              <span>{formatMonthLabel(hoveredPoint.monthKey, bcp47)}</span>
              {hoveredPoint.hasUpgrade && (
                <span className="badge badge-in-use" style={{ fontSize: '10px', padding: '1px 6px' }}>
                  {t('dashboard_chart_upgrade_milestone')}
                </span>
              )}
            </div>
            {hoveredPoint.highlights.length > 0 && (
              <div className="dash-chart-tooltip-sub">
                {hoveredPoint.highlights.join(' • ')}
              </div>
            )}
            <div className="dash-chart-tooltip-row" style={{ color: 'var(--accent-ruby)' }}>
              <span>{t('dashboard_chart_series_purchased')}</span>
              <strong className="font-mono">{formatCurrency(hoveredPoint.cumulativePurchased)}</strong>
            </div>
            <div className="dash-chart-tooltip-row" style={{ color: 'var(--accent-primary)' }}>
              <span>{t('dashboard_chart_series_net')}</span>
              <strong className="font-mono">{formatCurrency(hoveredPoint.cumulativeNetCost)}</strong>
            </div>
            {isDetailed && (
              <div className="dash-chart-tooltip-row" style={{ color: 'var(--accent-indigo)' }}>
                <span>{t('dashboard_chart_series_rig')}</span>
                <strong className="font-mono">{formatCurrency(hoveredPoint.rigValueAtDate)}</strong>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderYearlySvg = () => {
    const W = 740;
    const H = 202;
    const padL = 56;
    const padR = 20;
    const padT = 22;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const rawMax = Math.max(
      ...yearlyCashFlow.map((d) => Math.max(d.spent, d.recovered)),
      100
    );
    const maxY = computeNiceAxisMax(rawMax);
    const yAt = (v: number) => padT + plotH - (Math.max(0, v) / maxY) * plotH;
    const yTicks = [0, maxY / 2, maxY];
    const slotW = plotW / Math.max(yearlyCashFlow.length, 1);
    const barW = Math.min(26, Math.max(12, slotW * 0.22));

    return (
      <div className="dash-chart-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="dash-chart-svg" role="img" aria-label={t('dashboard_story_title_detailed')}>
          <defs>
            <linearGradient id="dashBarSpent" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-ruby)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="var(--accent-ruby)" stopOpacity="0.32" />
            </linearGradient>
            <linearGradient id="dashBarRec" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent-emerald)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="var(--accent-emerald)" stopOpacity="0.32" />
            </linearGradient>
          </defs>

          {yTicks.map((tick, idx) => {
            const ty = yAt(tick);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={ty}
                  x2={W - padR}
                  y2={ty}
                  stroke="rgba(255, 255, 255, 0.06)"
                  strokeDasharray={idx === 0 ? undefined : '3 4'}
                />
                <text
                  x={padL - 8}
                  y={ty + 3.5}
                  fill="var(--text-tertiary)"
                  fontSize="10.5"
                  fontFamily="var(--font-mono)"
                  textAnchor="end"
                >
                  {formatCompactAxisTick(tick, currencySymbol)}
                </text>
              </g>
            );
          })}

          {yearlyCashFlow.map((d, i) => {
            const cx = padL + slotW * i + slotW / 2;
            const spentH = d.spent > 0 ? Math.max(3, (d.spent / maxY) * plotH) : 0;
            const recH = d.recovered > 0 ? Math.max(3, (d.recovered / maxY) * plotH) : 0;
            return (
              <g key={d.year}>
                {d.isPeakYear && (
                  <rect
                    x={cx - barW - 14}
                    y={padT - 8}
                    width={barW * 2 + 28}
                    height={plotH + 12}
                    rx="8"
                    fill="rgba(var(--accent-primary-rgb), 0.045)"
                    stroke="rgba(var(--accent-primary-rgb), 0.16)"
                  />
                )}
                {spentH > 0 ? (
                  <>
                    <rect
                      x={cx - barW - 2}
                      y={padT + plotH - spentH}
                      width={barW}
                      height={spentH}
                      rx="4"
                      fill="url(#dashBarSpent)"
                    />
                    <text
                      x={cx - barW / 2 - 2}
                      y={padT + plotH - spentH - 5}
                      fill="var(--accent-ruby)"
                      fontSize="9.5"
                      fontFamily="var(--font-mono)"
                      textAnchor="middle"
                    >
                      {formatCompactAxisTick(d.spent, currencySymbol)}
                    </text>
                  </>
                ) : (
                  <rect
                    x={cx - barW - 2}
                    y={padT + plotH - 2}
                    width={barW}
                    height={2}
                    rx="1"
                    fill="rgba(255, 255, 255, 0.08)"
                  />
                )}
                {recH > 0 ? (
                  <>
                    <rect
                      x={cx + 2}
                      y={padT + plotH - recH}
                      width={barW}
                      height={recH}
                      rx="4"
                      fill="url(#dashBarRec)"
                    />
                    <text
                      x={cx + barW / 2 + 2}
                      y={padT + plotH - recH - 5}
                      fill="var(--accent-emerald)"
                      fontSize="9.5"
                      fontFamily="var(--font-mono)"
                      textAnchor="middle"
                    >
                      +{formatCompactAxisTick(d.recovered, currencySymbol)}
                    </text>
                  </>
                ) : (
                  <rect
                    x={cx + 2}
                    y={padT + plotH - 2}
                    width={barW}
                    height={2}
                    rx="1"
                    fill="rgba(255, 255, 255, 0.08)"
                  />
                )}
                <text
                  x={cx}
                  y={H - 8}
                  fill={d.isPeakYear ? 'var(--accent-primary)' : 'var(--text-muted)'}
                  fontSize="11.5"
                  fontWeight={d.isPeakYear ? '700' : '500'}
                  textAnchor="middle"
                >
                  {d.year}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <section
      className={isDetailed ? 'dashboard-widget-card dash-chart-card animate-slide-up' : 'calm-card dash-chart-card animate-slide-up'}
      aria-label={isDetailed ? t('dashboard_story_title_detailed') : t('dashboard_story_title')}
    >
      <div className="dash-chart-header">
        <div className="dash-chart-heading">
          <h2 className="calm-section-title">
            <TrendingUp size={15} color="var(--accent-primary)" />
            <span>{isDetailed ? t('dashboard_story_title_detailed') : t('dashboard_story_title')}</span>
            {!isDetailed && rangeSpan && (
              <span className="font-mono dash-chart-range-pill">{rangeSpan}</span>
            )}
          </h2>
          <p className="calm-section-sub">
            {!isDetailed
              ? t('dashboard_story_subtitle_overview')
              : activeMode === 'cumulative'
              ? t('dashboard_story_subtitle_cumulative')
              : t('dashboard_story_subtitle_yearly')}
          </p>
        </div>

        <div className="dash-chart-controls">
          {isDetailed && (
            <div className="mode-segmented-control" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={chartMode === 'cumulative'}
                className={`mode-segment-btn ${chartMode === 'cumulative' ? 'active' : ''}`}
                onClick={() => setChartMode('cumulative')}
              >
                {t('dashboard_chart_mode_cumulative')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={chartMode === 'yearly'}
                className={`mode-segment-btn ${chartMode === 'yearly' ? 'active' : ''}`}
                onClick={() => setChartMode('yearly')}
              >
                {t('dashboard_chart_mode_yearly')}
              </button>
            </div>
          )}

          {!isDetailed && latestPoint && (
            <div className="dash-chart-legend">
              <span className="dash-chart-legend-item">
                <span className="dash-legend-line" style={{ backgroundColor: 'var(--accent-primary)' }} />
                <span>{t('dashboard_chart_series_net')}</span>
              </span>
              <span className="dash-chart-legend-item">
                <span className="dash-legend-line dash-legend-dashed" style={{ borderColor: 'var(--accent-ruby)' }} />
                <span>{t('dashboard_chart_series_purchased')}</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {isDetailed && hasData && (
        <div className="dash-chart-legend" style={{ marginBottom: '10px' }}>
          {activeMode === 'cumulative' ? (
            <>
              <span className="dash-chart-legend-item">
                <span className="dash-legend-line dash-legend-dashed" style={{ borderColor: 'var(--accent-ruby)' }} />
                <span>
                  {t('dashboard_chart_series_purchased')}
                  {latestPoint ? ` (${formatCurrency(latestPoint.cumulativePurchased)})` : ''}
                </span>
              </span>
              <span className="dash-chart-legend-item">
                <span className="dash-legend-line" style={{ backgroundColor: 'var(--accent-primary)' }} />
                <span>
                  {t('dashboard_chart_series_net')}
                  {latestPoint ? ` (${formatCurrency(latestPoint.cumulativeNetCost)})` : ''}
                </span>
              </span>
              <span className="dash-chart-legend-item">
                <span className="dash-legend-line" style={{ backgroundColor: 'var(--accent-indigo)' }} />
                <span>
                  {t('dashboard_chart_series_rig')}
                  {latestPoint ? ` (${formatCurrency(latestPoint.rigValueAtDate)})` : ''}
                </span>
              </span>
            </>
          ) : (
            <>
              <span className="dash-chart-legend-item">
                <span className="dash-legend-dot" style={{ backgroundColor: 'var(--accent-ruby)' }} />
                <span>{t('dashboard_chart_yearly_spent')}</span>
              </span>
              <span className="dash-chart-legend-item">
                <span className="dash-legend-dot" style={{ backgroundColor: 'var(--accent-emerald)' }} />
                <span>{t('dashboard_chart_series_recovered')}</span>
              </span>
            </>
          )}
        </div>
      )}

      {!hasData ? (
        <div className="dash-chart-empty">{t('dashboard_chart_empty')}</div>
      ) : activeMode === 'cumulative' ? (
        renderCumulativeSvg()
      ) : (
        renderYearlySvg()
      )}
    </section>
  );
};

interface DashboardRigDonutCardProps {
  slices: CurrentRigCategorySlice[];
  currentRigCost: number;
  installedCount: number;
}

export const DashboardRigDonutCard: React.FC<DashboardRigDonutCardProps> = ({
  slices,
  currentRigCost,
  installedCount,
}) => {
  const { t, formatCurrency } = useTranslation();

  // Top 5 categories individually; aggregate any remaining categories into a clean "Other (N)" slice
  const displaySlices = useMemo(() => {
    const priced = slices.filter((s) => s.totalCost > 0);
    if (priced.length <= 6) {
      return priced.map((s) => ({
        key: s.category,
        label: getCategoryLabel(s.category, t),
        totalCost: s.totalCost,
        percentage: s.percentage,
        color: CATEGORY_COLOR_VAR[s.category] || 'var(--cat-other)',
      }));
    }
    const top = priced.slice(0, 5);
    const rest = priced.slice(5);
    const restCost = Number(rest.reduce((acc, s) => acc + s.totalCost, 0).toFixed(2));
    const restCount = rest.reduce((acc, s) => acc + s.componentsCount, 0);
    const restPct =
      currentRigCost > 0 ? Number(((restCost / currentRigCost) * 100).toFixed(1)) : 0;

    return [
      ...top.map((s) => ({
        key: s.category,
        label: getCategoryLabel(s.category, t),
        totalCost: s.totalCost,
        percentage: s.percentage,
        color: CATEGORY_COLOR_VAR[s.category] || 'var(--cat-other)',
      })),
      {
        key: 'grouped-other',
        label: t('dashboard_donut_other_group', { count: restCount }),
        totalCost: restCost,
        percentage: restPct,
        color: 'var(--text-tertiary)',
      },
    ];
  }, [slices, currentRigCost, t]);

  const R = 52;
  const C = 2 * Math.PI * R;
  let runningOffset = 0;

  return (
    <section className="dashboard-widget-card dash-chart-card animate-slide-up" aria-label={t('dashboard_donut_title')}>
      <div className="dash-chart-header" style={{ marginBottom: '10px' }}>
        <div>
          <h2 className="calm-section-title">
            <PieChart size={15} color="var(--accent-indigo)" />
            <span>{t('dashboard_donut_title')}</span>
          </h2>
          <p className="calm-section-sub">{t('dashboard_donut_subtitle')}</p>
        </div>
      </div>

      {displaySlices.length === 0 || currentRigCost <= 0 ? (
        <div className="dash-chart-empty">{t('dashboard_donut_empty')}</div>
      ) : (
        <div className="dash-donut-body">
          <svg viewBox="0 0 132 132" className="dash-donut-svg" role="img" aria-label={t('dashboard_donut_title')}>
            <circle
              cx="66"
              cy="66"
              r={R}
              fill="none"
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth="12"
            />
            {displaySlices.map((slice) => {
              const segLen = Math.max(0, (slice.percentage / 100) * C);
              const gap = displaySlices.length > 1 ? 2 : 0;
              const dashLen = Math.max(1, segLen - gap);
              const dashOffset = -runningOffset;
              runningOffset += segLen;
              return (
                <circle
                  key={slice.key}
                  cx="66"
                  cy="66"
                  r={R}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth="12"
                  strokeDasharray={`${dashLen.toFixed(2)} ${(C - dashLen).toFixed(2)}`}
                  strokeDashoffset={dashOffset.toFixed(2)}
                  transform="rotate(-90 66 66)"
                />
              );
            })}
            <text
              x="66"
              y="62"
              textAnchor="middle"
              fill="var(--text-primary)"
              fontFamily="var(--font-mono)"
              fontSize="13.5"
              fontWeight="700"
            >
              {formatCurrency(currentRigCost)}
            </text>
            <text
              x="66"
              y="78"
              textAnchor="middle"
              fill="var(--text-muted)"
              fontFamily="var(--font-sans)"
              fontSize="10"
            >
              {t('dashboard_donut_center_parts', { count: installedCount })}
            </text>
          </svg>

          <div className="dash-donut-legend">
            {displaySlices.map((slice) => (
              <div key={slice.key} className="dash-donut-row">
                <span className="dash-donut-label-wrap">
                  <span className="dash-legend-dot" style={{ backgroundColor: slice.color }} />
                  <span className="dash-donut-label" title={slice.label}>{slice.label}</span>
                </span>
                <span className="dash-donut-values font-mono">
                  <span className="dash-donut-amount">{formatCurrency(slice.totalCost)}</span>
                  <span className="dash-donut-pct">{slice.percentage}%</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
