import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

function EarningsQualityChart({ data, formatCurrency }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: '#a1a1aa', fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: '#71717a', fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          contentStyle={{
            background: 'rgba(5, 5, 5, 0.96)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px',
            color: '#fafafa',
          }}
          formatter={(value) => formatCurrency(Number(value))}
        />
        <Bar dataKey="netIncome" radius={[10, 10, 0, 0]} name="Net Income">
          {data.map((entry, index) => (
            <Cell
              key={`net-income-${index}`}
              fill={entry.netIncome < 0 ? '#fb7185' : '#34d399'}
            />
          ))}
        </Bar>
        <Bar
          dataKey="operatingCashFlow"
          radius={[10, 10, 0, 0]}
          name="Operating Cash Flow"
        >
          {data.map((entry, index) => (
            <Cell
              key={`cash-flow-${index}`}
              fill={entry.operatingCashFlow < 0 ? '#f59e0b' : '#60a5fa'}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export default EarningsQualityChart
