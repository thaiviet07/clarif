import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import InspectableFrame from './InspectableFrame.jsx'

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
})

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
})

const DONUT_COLORS = ['#B42318', '#A15C07', '#173F8A', '#0B6E4F', '#2C6ECB']
const CHART_MOTION = {
  isAnimationActive: true,
  animationDuration: 920,
  animationEasing: 'ease-out',
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Number(value) || 0))
}

function formatMetric(value, suffix = '') {
  if (!Number.isFinite(value)) {
    return '--'
  }

  return `${NUMBER_FORMATTER.format(value)}${suffix}`
}

function formatMoney(value) {
  if (!Number.isFinite(value)) {
    return '--'
  }

  return MONEY_FORMATTER.format(value)
}

function getToneColor(tone) {
  if (tone === 'critical') {
    return '#B42318'
  }

  if (tone === 'warning') {
    return '#A15C07'
  }

  return '#0B6E4F'
}

function buildKeywordData(exaItems) {
  const counter = new Map()

  exaItems.forEach((item) => {
    item.signals.forEach((signal) => {
      counter.set(signal, (counter.get(signal) ?? 0) + 1)
    })
  })

  return [...counter.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value)
    .slice(0, 6)
}

function buildSourceData(exaItems) {
  const counter = new Map()

  exaItems.forEach((item) => {
    const label = item.domain || item.source || 'unknown'
    counter.set(label, (counter.get(label) ?? 0) + 1)
  })

  return [...counter.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value)
    .slice(0, 6)
}

function buildToneMix(exaItems) {
  const tones = ['critical', 'warning', 'healthy']

  return tones
    .map((tone) => ({
      label: tone,
      value: exaItems.filter((item) => item.tone === tone).length,
    }))
    .filter((item) => item.value > 0)
}

function buildFallbackScores(currentRatio, debtToEquity, netProfitMargin) {
  return [
    {
      label: 'Liquidity',
      value: clamp(Number.isFinite(currentRatio) ? currentRatio * 40 : 0),
      tone: currentRatio < 1 ? 'critical' : currentRatio <= 1.5 ? 'warning' : 'healthy',
    },
    {
      label: 'Leverage',
      value: clamp(Number.isFinite(debtToEquity) ? 100 - debtToEquity * 25 : 0),
      tone: debtToEquity > 2 ? 'critical' : debtToEquity >= 1 ? 'warning' : 'healthy',
    },
    {
      label: 'Profitability',
      value: clamp(netProfitMargin),
      tone: netProfitMargin < 0 ? 'critical' : netProfitMargin < 10 ? 'warning' : 'healthy',
    },
    {
      label: 'Cash Quality',
      value: 45,
      tone: 'warning',
    },
  ]
}

function buildFallbackBenchmark(currentRatio, debtToEquity, netProfitMargin, exaItems) {
  return [
    {
      label: 'Liquidity',
      value: clamp(Number.isFinite(currentRatio) ? currentRatio * 40 : 0),
      benchmark: 62,
    },
    {
      label: 'Leverage',
      value: clamp(Number.isFinite(debtToEquity) ? 100 - debtToEquity * 25 : 0),
      benchmark: 58,
    },
    {
      label: 'Margin',
      value: clamp(netProfitMargin),
      benchmark: 55,
    },
    {
      label: 'External',
      value: clamp(100 - exaItems.length * 12),
      benchmark: 64,
    },
  ]
}

function buildScenarioFallback() {
  return [
    { label: 'Abort', value: 34 },
    { label: 'Watch', value: 38 },
    { label: 'Invest', value: 28 },
  ]
}

function DeckPanel({ eyebrow, title, children, inspectable }) {
  return (
    <InspectableFrame
      active={inspectable?.active}
      onInspect={inspectable?.onInspect}
      context={inspectable?.context}
      className="motion-surface motion-curve-hover rounded-[16px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-3 shadow-[0px_10px_26px_rgba(17,34,68,0.06)]"
    >
      <p className="text-[11px] font-medium text-[#60708C]">{eyebrow}</p>
      <h3 className="mt-1 text-[14px] font-bold text-[#183B68]">{title}</h3>
      <div className="mt-3 h-[180px]">{children}</div>
    </InspectableFrame>
  )
}

function TapeCard({ label, value, tone, progress, inspectable }) {
  return (
    <InspectableFrame
      active={inspectable?.active}
      onInspect={inspectable?.onInspect}
      context={inspectable?.context}
      className="motion-surface motion-curve-hover rounded-[16px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] px-3 py-3 shadow-[0px_10px_26px_rgba(17,34,68,0.06)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium text-[#60708C]">{label}</span>
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getToneColor(tone) }} />
      </div>
      <div className="mt-2 font-mono text-sm font-extrabold text-[#102A56]">{value}</div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EAF0F9]">
        <div
          className="motion-progress h-full rounded-full"
          style={{
            width: `${clamp(progress)}%`,
            backgroundColor: getToneColor(tone),
          }}
        />
      </div>
    </InspectableFrame>
  )
}

function DenseAnalyticsDeck({
  financials,
  aiSignal,
  exaItems,
  currentRatio,
  debtToEquity,
  netProfitMargin,
  hasCashQualityRisk,
  inspectMode = false,
  onInspect,
}) {
  const workingCapital = financials.current_assets - financials.current_liabilities
  const accrualGap = financials.net_income - financials.operating_cash_flow
  const cashConversion =
    financials.net_income === 0
      ? 0
      : (financials.operating_cash_flow / Math.abs(financials.net_income)) * 100
  const debtShare =
    financials.total_debt + financials.total_equity === 0
      ? 0
      : (financials.total_debt / (financials.total_debt + financials.total_equity)) * 100
  const equityBuffer = financials.total_equity - financials.total_debt

  const keywordData = buildKeywordData(exaItems)
  const sourceData = buildSourceData(exaItems)
  const toneMix = buildToneMix(exaItems)
  const radarData = aiSignal?.scores?.length
    ? aiSignal.scores
    : buildFallbackScores(currentRatio, debtToEquity, netProfitMargin)
  const benchmarkData = aiSignal?.benchmark?.length
    ? aiSignal.benchmark
    : buildFallbackBenchmark(currentRatio, debtToEquity, netProfitMargin, exaItems)
  const scenarioData = aiSignal?.scenario_probabilities?.length
    ? aiSignal.scenario_probabilities
    : buildScenarioFallback()
  const findings = aiSignal?.findings?.slice(0, 4) ?? []
  const questions = aiSignal?.diligence_questions?.slice(0, 4) ?? []

  const scoreTape = [
    {
      label: 'Curr Ratio',
      value: formatMetric(currentRatio),
      tone: currentRatio < 1 ? 'critical' : currentRatio <= 1.5 ? 'warning' : 'healthy',
      progress: Number.isFinite(currentRatio) ? currentRatio * 42 : 0,
    },
    {
      label: 'D / E',
      value: formatMetric(debtToEquity),
      tone: debtToEquity > 2 ? 'critical' : debtToEquity >= 1 ? 'warning' : 'healthy',
      progress: Number.isFinite(debtToEquity) ? 100 - debtToEquity * 30 : 0,
    },
    {
      label: 'WC',
      value: formatMoney(workingCapital),
      tone: workingCapital < 0 ? 'critical' : workingCapital === 0 ? 'warning' : 'healthy',
      progress: clamp(Math.abs(workingCapital) / 1000000),
    },
    {
      label: 'Accrual Gap',
      value: formatMoney(accrualGap),
      tone: accrualGap > 0 ? 'warning' : 'healthy',
      progress: clamp(Math.abs(accrualGap) / 1000000),
    },
    {
      label: 'OCF Conv',
      value: formatMetric(cashConversion, '%'),
      tone: cashConversion < 50 ? 'critical' : cashConversion < 90 ? 'warning' : 'healthy',
      progress: clamp(cashConversion),
    },
    {
      label: 'Debt Share',
      value: formatMetric(debtShare, '%'),
      tone: debtShare > 65 ? 'critical' : debtShare > 45 ? 'warning' : 'healthy',
      progress: debtShare,
    },
    {
      label: 'Forensic',
      value: `${aiSignal?.summary?.overall_forensic_score ?? 0}/100`,
      tone:
        (aiSignal?.summary?.overall_forensic_score ?? 0) >= 70
          ? 'healthy'
          : (aiSignal?.summary?.overall_forensic_score ?? 0) >= 40
            ? 'warning'
            : 'critical',
      progress: aiSignal?.summary?.overall_forensic_score ?? 0,
    },
    {
      label: 'Confidence',
      value: `${aiSignal?.summary?.data_confidence ?? 0}/100`,
      tone:
        (aiSignal?.summary?.data_confidence ?? 0) >= 70
          ? 'healthy'
          : (aiSignal?.summary?.data_confidence ?? 0) >= 45
            ? 'warning'
            : 'critical',
      progress: aiSignal?.summary?.data_confidence ?? 0,
    },
  ]

  const earningsData = [
    { label: 'Net Income', value: financials.net_income },
    { label: 'Op Cash Flow', value: financials.operating_cash_flow },
    { label: 'Accrual Gap', value: accrualGap },
    { label: 'Working Cap', value: workingCapital },
  ]

  const structureData = [
    { label: 'Curr Assets', value: financials.current_assets },
    { label: 'Curr Liab', value: financials.current_liabilities },
    { label: 'Debt', value: financials.total_debt },
    { label: 'Equity', value: financials.total_equity },
  ]

  const capitalPressureData = [
    { label: 'Liquidity Pressure', value: clamp(100 - currentRatio * 35) },
    { label: 'Leverage Pressure', value: clamp(debtToEquity * 30) },
    { label: 'Cash Strain', value: clamp(hasCashQualityRisk ? 88 : 36) },
    { label: 'Equity Cushion', value: clamp(100 - debtShare) },
  ]

  const tooltipStyle = {
    background: '#FFFFFF',
    border: '1px solid #D8E2F0',
    borderRadius: '12px',
    color: '#183B68',
    boxShadow: '0px 10px 26px rgba(17,34,68,0.06)',
  }

  function buildDeckInspectable(context) {
    return {
      active: inspectMode,
      onInspect,
      context,
    }
  }

  return (
    <section className="glass-panel motion-surface motion-stagger-5 p-4">
      <div className="flex flex-col gap-2 border-b border-[#E7EDF8] pb-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-medium text-[#60708C]">Diagnostic workbench</p>
          <h2 className="mt-1 text-lg font-semibold text-[#183B68]">
            Portfolio-style financial, external, and signal diagnostics
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 text-[10px] text-[#60708C]">
          <span className="motion-pill rounded-full border border-[#D8E2F0] bg-[#F4F8FF] px-2 py-1">
            {exaItems.length} exa items
          </span>
          <span className="motion-pill rounded-full border border-[#D8E2F0] bg-[#F4F8FF] px-2 py-1">
            {aiSignal?.summary?.document_type ?? 'heuristic pending'}
          </span>
        </div>
      </div>

      <div className="mt-3 grid gap-2 md:grid-cols-4 xl:grid-cols-8">
        {scoreTape.map((item) => (
          <TapeCard
            key={item.label}
            label={item.label}
            value={item.value}
            tone={item.tone}
            progress={item.progress}
            inspectable={buildDeckInspectable({
              category: 'score-tape',
              label: item.label,
              value: item.value,
              detail: `Progress score ${Math.round(item.progress)}/100 in the dense analytics tape.`,
              tone: item.tone,
            })}
          />
        ))}
      </div>

      {hasCashQualityRisk ? (
        <div className="motion-slide-up mt-3 rounded-[14px] border border-[#F0C9C6] bg-[#FFF1F0] px-3 py-2 text-xs font-medium text-[#B42318]">
          Critical cash quality mismatch detected between accrual earnings and operating cash.
        </div>
      ) : null}

      <div className="mt-3 grid gap-3 xl:grid-cols-4">
        <DeckPanel
          eyebrow="Internal Metrics"
          title="Earnings vs Cash"
          inspectable={buildDeckInspectable({
            category: 'chart-panel',
            label: 'Earnings vs Cash',
            value: `Net income ${formatMoney(financials.net_income)}, operating cash flow ${formatMoney(financials.operating_cash_flow)}`,
            detail: 'Compares accrual earnings against operating cash to surface cash-quality risk and working-capital distortion.',
            tone: hasCashQualityRisk ? 'critical' : 'healthy',
          })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={earningsData} margin={{ top: 8, left: -12, right: 8, bottom: 0 }} barSize={20}>
              <CartesianGrid stroke="#E7EDF8" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#60708C', fontSize: 10 }} />
              <YAxis tick={{ fill: '#60708C', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatMoney(Number(value))} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} {...CHART_MOTION}>
                {earningsData.map((entry) => (
                  <Cell
                    key={entry.label}
                    fill={entry.value < 0 ? '#B42318' : entry.label === 'Op Cash Flow' ? '#173F8A' : '#0B6E4F'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </DeckPanel>

        <DeckPanel
          eyebrow="Balance Sheet"
          title="Structure Snapshot"
          inspectable={buildDeckInspectable({
            category: 'chart-panel',
            label: 'Structure Snapshot',
            value: `Assets ${formatMoney(financials.current_assets)}, liabilities ${formatMoney(financials.current_liabilities)}, debt ${formatMoney(financials.total_debt)}, equity ${formatMoney(financials.total_equity)}`,
            detail: 'Shows the extracted balance-sheet structure so Kirk can explain short-term liquidity and capital structure together.',
          })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={structureData} margin={{ top: 8, left: -12, right: 8, bottom: 0 }} barSize={18}>
              <CartesianGrid stroke="#E7EDF8" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#60708C', fontSize: 10 }} />
              <YAxis tick={{ fill: '#60708C', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatMoney(Number(value))} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} {...CHART_MOTION}>
                {structureData.map((entry, index) => (
                  <Cell key={entry.label} fill={['#0B6E4F', '#A15C07', '#B42318', '#173F8A'][index]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </DeckPanel>

        <DeckPanel
          eyebrow="Stress View"
          title="Pressure Index"
          inspectable={buildDeckInspectable({
            category: 'chart-panel',
            label: 'Pressure Index',
            value: `Liquidity ${Math.round(capitalPressureData[0].value)}, leverage ${Math.round(capitalPressureData[1].value)}, cash strain ${Math.round(capitalPressureData[2].value)}`,
            detail: 'A normalized pressure view that compresses the financial snapshot into operating stress scores.',
          })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={capitalPressureData} layout="vertical" margin={{ top: 8, left: 10, right: 10, bottom: 0 }}>
              <CartesianGrid stroke="#E7EDF8" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#60708C', fontSize: 10 }} />
              <YAxis dataKey="label" type="category" width={86} tick={{ fill: '#60708C', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}/100`} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} {...CHART_MOTION}>
                {capitalPressureData.map((entry) => (
                  <Cell
                    key={entry.label}
                    fill={entry.value >= 70 ? '#B42318' : entry.value >= 45 ? '#A15C07' : '#0B6E4F'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </DeckPanel>

        <DeckPanel
          eyebrow="Signal Mix"
          title="External Tone Split"
          inspectable={buildDeckInspectable({
            category: 'chart-panel',
            label: 'External Tone Split',
            value: `${exaItems.length} Exa items`,
            detail: 'Breaks external reporting into critical, warning, and healthy buckets so Kirk can explain external pressure quickly.',
          })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={toneMix.length ? toneMix : [{ label: 'neutral', value: 1 }]}
                dataKey="value"
                nameKey="label"
                innerRadius={42}
                outerRadius={68}
                paddingAngle={3}
                {...CHART_MOTION}
              >
                {(toneMix.length ? toneMix : [{ label: 'neutral', value: 1 }]).map((entry, index) => (
                  <Cell key={entry.label} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value} hits`} />
            </PieChart>
          </ResponsiveContainer>
        </DeckPanel>

        <DeckPanel
          eyebrow="AI Risk Layer"
          title="Risk Radar"
          inspectable={buildDeckInspectable({
            category: 'chart-panel',
            label: 'Risk Radar',
            value: aiSignal?.summary?.overall_forensic_score
              ? `${aiSignal.summary.overall_forensic_score}/100 forensic score`
              : 'No AI summary yet',
            detail: 'Radar summarizing the heuristic AI risk layer across liquidity, leverage, profitability, cash quality, and related dimensions.',
          })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid stroke="#E7EDF8" />
              <PolarAngleAxis dataKey="label" tick={{ fill: '#60708C', fontSize: 10 }} />
              <Radar dataKey="value" stroke="#173F8A" fill="#173F8A" fillOpacity={0.16} {...CHART_MOTION} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}/100`} />
            </RadarChart>
          </ResponsiveContainer>
        </DeckPanel>

        <DeckPanel
          eyebrow="Benchmark"
          title="Diagnostic Curve"
          inspectable={buildDeckInspectable({
            category: 'chart-panel',
            label: 'Diagnostic Curve',
            value: `${benchmarkData.length} benchmark comparisons`,
            detail: 'Compares current extracted or inferred operating scores against benchmark reference values.',
          })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={benchmarkData} margin={{ top: 8, left: -12, right: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="benchmarkArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#173F8A" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#173F8A" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#E7EDF8" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#60708C', fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#60708C', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}/100`} />
              <Area type="monotone" dataKey="value" stroke="#173F8A" fill="url(#benchmarkArea)" strokeWidth={2.5} {...CHART_MOTION} />
              <Line type="monotone" dataKey="benchmark" stroke="#90A4C1" strokeWidth={2} dot={false} {...CHART_MOTION} />
            </AreaChart>
          </ResponsiveContainer>
        </DeckPanel>

        <DeckPanel
          eyebrow="Signal Keywords"
          title="Keyword Intensity"
          inspectable={buildDeckInspectable({
            category: 'chart-panel',
            label: 'Keyword Intensity',
            value: `${keywordData.length} tracked keywords`,
            detail: 'Counts repeated risk words from the Exa signal feed so Kirk can explain what type of external issue is clustering.',
          })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={keywordData.length ? keywordData : [{ label: 'none', value: 0 }]} margin={{ top: 8, left: -12, right: 8, bottom: 0 }} barSize={16}>
              <CartesianGrid stroke="#E7EDF8" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#60708C', fontSize: 10 }} />
              <YAxis tick={{ fill: '#60708C', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value} mentions`} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#173F8A" {...CHART_MOTION} />
            </BarChart>
          </ResponsiveContainer>
        </DeckPanel>

        <DeckPanel
          eyebrow="Decision Range"
          title="Scenario Probabilities"
          inspectable={buildDeckInspectable({
            category: 'chart-panel',
            label: 'Scenario Probabilities',
            value: `${scenarioData.map((item) => `${item.label} ${item.value}%`).join(', ')}`,
            detail: 'Heuristic distribution across invest, watch, and abort scenarios based on the extracted snapshot and AI signal layer.',
          })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scenarioData} margin={{ top: 8, left: -12, right: 8, bottom: 0 }} barSize={18}>
              <CartesianGrid stroke="#E7EDF8" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#60708C', fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#60708C', fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}%`} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} {...CHART_MOTION}>
                {scenarioData.map((entry) => (
                  <Cell
                    key={entry.label}
                    fill={
                      entry.label.toLowerCase() === 'abort'
                        ? '#B42318'
                        : entry.label.toLowerCase() === 'watch'
                          ? '#A15C07'
                          : '#0B6E4F'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </DeckPanel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="motion-surface motion-curve-hover rounded-[16px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-3 shadow-[0px_10px_26px_rgba(17,34,68,0.06)]">
          <p className="text-[11px] font-medium text-[#60708C]">External source map</p>
          <div className="mt-3 space-y-2">
            {(sourceData.length ? sourceData : [{ label: 'no-source', value: 0 }]).map((item) => (
              <div key={item.label} className="grid grid-cols-[96px_minmax(0,1fr)_40px] items-center gap-3 text-[11px]">
                <span className="truncate text-[#60708C]">{item.label}</span>
                <div className="h-2 overflow-hidden rounded-full bg-[#EAF0F9]">
                  <div
                    className="motion-progress h-full rounded-full bg-[#2C6ECB]"
                    style={{ width: `${clamp(item.value * 22)}%` }}
                  />
                </div>
                <span className="text-right font-mono text-[#102A56]">{item.value}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {radarData.slice(0, 6).map((item) => (
              <div
                key={item.label}
                className="motion-surface motion-curve-hover rounded-[12px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-medium text-[#60708C]">{item.label}</span>
                  <span className="font-mono text-xs text-[#102A56]">{item.value}/100</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EAF0F9]">
                  <div
                    className="motion-progress h-full rounded-full"
                    style={{
                      width: `${clamp(item.value)}%`,
                      backgroundColor: getToneColor(item.tone),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-3">
          <div className="motion-surface motion-curve-hover rounded-[16px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-3 shadow-[0px_10px_26px_rgba(17,34,68,0.06)]">
            <p className="text-[11px] font-medium text-[#60708C]">Key findings</p>
            <div className="mt-3 space-y-2">
              {(findings.length ? findings : ['No AI findings available yet.']).map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  className="motion-surface motion-curve-hover rounded-[12px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2 text-xs leading-5 text-[#183B68]"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="motion-surface motion-curve-hover rounded-[16px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-3 shadow-[0px_10px_26px_rgba(17,34,68,0.06)]">
            <p className="text-[11px] font-medium text-[#60708C]">Diligence queue</p>
            <div className="mt-3 space-y-2">
              {(questions.length ? questions : ['No diligence queue generated yet.']).map((item, index) => (
                <div
                  key={`${item}-${index}`}
                  className="motion-surface motion-curve-hover rounded-[12px] border border-[#F1DFB8] bg-[#FFF8E8] px-3 py-2 text-xs leading-5 text-[#183B68]"
                >
                  {item}
                </div>
              ))}
            </div>
            <div className="motion-surface mt-3 rounded-[12px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2 text-[11px] text-[#60708C]">
              Equity buffer: <span className="font-mono text-[#102A56]">{formatMoney(equityBuffer)}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default DenseAnalyticsDeck
