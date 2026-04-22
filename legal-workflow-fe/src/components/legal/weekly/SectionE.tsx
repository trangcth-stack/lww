interface SectionEProps {
  value: string
  onChange: (value: string) => void
}

export function SectionE({ value, onChange }: SectionEProps) {
  return (
    <div data-testid="section-e">
      <h3 className="font-semibold text-sm mb-2">E. Cần sếp quyết định</h3>
      <textarea
        data-testid="section-e-textarea"
        className="w-full border rounded p-2 text-sm min-h-[100px]"
        placeholder="Nhập nội dung cần sếp quyết định..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
