interface AlignmentItem {
  legal_group: string
  goal_count: number
  actual_count: number
  score: number
}

interface QuarterlyAlignmentPanelProps {
  alignment?: AlignmentItem[] | null
}

function scoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 50) return 'text-yellow-600'
  return 'text-red-600'
}

function barColor(score: number): string {
  if (score >= 80) return 'bg-green-500'
  if (score >= 50) return 'bg-yellow-500'
  return 'bg-red-500'
}

export function QuarterlyAlignmentPanel({ alignment: rawAlignment }: QuarterlyAlignmentPanelProps) {
  const alignment = rawAlignment ?? []
  if (alignment.length === 0) return null

  return (
    <div data-testid="quarterly-alignment" className="mb-6">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-gray-600 text-left">
            <th className="py-2 px-2">Legal Group</th>
            <th className="py-2 px-2">Goal</th>
            <th className="py-2 px-2">Actual</th>
            <th className="py-2 px-2">Score</th>
            <th className="py-2 px-2">Progress</th>
          </tr>
        </thead>
        <tbody>
          {alignment.map((item) => {
            const score = item.goal_count === 0 ? 0 : Math.min(100, Math.round((item.actual_count / item.goal_count) * 100))
            return (
              <tr key={item.legal_group} data-testid={`alignment-row-${item.legal_group}`} className="border-b border-gray-100">
                <td className="py-2 px-2 font-medium">{item.legal_group}</td>
                <td className="py-2 px-2">{item.goal_count}</td>
                <td className="py-2 px-2">{item.actual_count}</td>
                <td className={`py-2 px-2 font-bold ${scoreColor(score)}`} data-testid={`score-${item.legal_group}`}>
                  {score}%
                </td>
                <td className="py-2 px-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      data-testid={`bar-${item.legal_group}`}
                      className={`h-2 rounded-full ${barColor(score)}`}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
