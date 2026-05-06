interface LoadingSpinnerProps { label?: string; testId?: string }

export function LoadingSpinner({ label = 'Đang tải...', testId }: LoadingSpinnerProps) {
  return (
    <div data-testid={testId} className="flex items-center justify-center h-64">
      <div data-testid="loading-state" className="flex items-center gap-3">
        <div className="w-5 h-5 border-2 border-[#5B5BD6] border-t-transparent rounded-full animate-spin" />
        <span className="text-[14px]" style={{ color: '#60646C' }}>{label}</span>
      </div>
    </div>
  )
}
