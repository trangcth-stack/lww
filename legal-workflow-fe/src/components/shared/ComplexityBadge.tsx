import { ComplexityLevel } from '../../types/lf410'

const LABELS: Record<ComplexityLevel, string> = {
  [ComplexityLevel.L1]: 'Chaotic',
  [ComplexityLevel.L2]: 'Complex',
  [ComplexityLevel.L3]: 'Complicated',
  [ComplexityLevel.L4]: 'Simple',
}

export function ComplexityBadge({ level }: { level: ComplexityLevel }) {
  return (
    <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
      {LABELS[level] || level}
    </span>
  )
}
