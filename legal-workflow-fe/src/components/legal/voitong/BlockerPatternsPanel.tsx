interface BlockerPattern {
  pattern: string
  count: number
  suggestion?: string
}

interface BlockerPatternsPanelProps {
  patterns?: BlockerPattern[] | null
}

export function BlockerPatternsPanel({ patterns: rawPatterns }: BlockerPatternsPanelProps) {
  const patterns = rawPatterns ?? []
  return (
    <div data-testid="blocker-patterns">
      <h3 className="font-semibold text-sm mb-3">Blocker Patterns</h3>
      {patterns.length === 0 ? (
        <p className="text-gray-500 text-sm">Không có blocker nào trong quý này</p>
      ) : (
        <div className="space-y-2">
          {patterns.map((p, i) => (
            <div key={i} data-testid={`pattern-${i}`} className="flex items-center gap-3 text-sm border rounded p-2">
              <span className="font-medium">{p.pattern}</span>
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${p.count >= 3 ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-600'}`}>
                {p.count}x{p.count >= 3 && ' — Systemic'}
              </span>
              {p.suggestion && <span className="text-gray-500 text-xs">{p.suggestion}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
