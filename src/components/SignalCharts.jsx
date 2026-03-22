import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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

const PIE_COLORS = ['#f87171', '#f59e0b', '#38bdf8', '#34d399', '#a78bfa']

function ChartPanel({ title, eyebrow, children }) {
  return (
    <div className="rounded-[18px] border border-white/8 bg-black/20 p-4">
      <p className="text-[11px] uppercase tracking-[0.24em] text-zinc-500">{eyebrow}</p>
      <h3 className="mt-1 text-sm font-semibold text-white">{title}</h3>
      <div className="mt-4 h-[220px]">{children}</div>
    </div>
  )
}

function SignalCharts({ signal }) {
  const tooltipStyle = {
    background: 'rgba(5, 5, 5, 0.96)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '14px',
    color: '#fafafa',
  }

  return (
    <div className="grid gap-4 2xl:grid-cols-2">
      <ChartPanel eyebrow="AI Signal Layer" title="Risk Radar">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={signal.scores}>
            <PolarGrid stroke="rgba(255,255,255,0.08)" />
            <PolarAngleAxis dataKey="label" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
            <Radar
              dataKey="value"
              stroke="#f59e0b"
              fill="#f59e0b"
              fillOpacity={0.24}
            />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}/100`} />
          </RadarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel eyebrow="Benchmark" title="Score vs Reference">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={signal.benchmark} layout="vertical" margin={{ left: 12, right: 8 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
            <XAxis type="number" domain={[0, 100]} tick={{ fill: '#71717a', fontSize: 11 }} />
            <YAxis
              dataKey="label"
              type="category"
              width={92}
              tick={{ fill: '#a1a1aa', fontSize: 11 }}
            />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}/100`} />
            <Bar dataKey="benchmark" fill="#27272a" radius={[0, 8, 8, 0]} />
            <Bar dataKey="value" fill="#38bdf8" radius={[0, 8, 8, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel eyebrow="Risk Allocation" title="Pressure Mix">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={signal.risk_mix}
              dataKey="value"
              nameKey="label"
              innerRadius={50}
              outerRadius={78}
              paddingAngle={3}
            >
              {signal.risk_mix.map((entry, index) => (
                <Cell key={`${entry.label}-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}%`} />
          </PieChart>
        </ResponsiveContainer>
      </ChartPanel>

      <ChartPanel eyebrow="Decision Range" title="Scenario Probabilities">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={signal.scenario_probabilities}>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fill: '#71717a', fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}%`} />
            <Bar dataKey="value" radius={[8, 8, 0, 0]}>
              {signal.scenario_probabilities.map((entry, index) => (
                <Cell
                  key={`${entry.label}-${index}`}
                  fill={
                    entry.label.toLowerCase() === 'abort'
                      ? '#fb7185'
                      : entry.label.toLowerCase() === 'watch'
                        ? '#f59e0b'
                        : '#34d399'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
    </div>
  )
}

export default SignalCharts
