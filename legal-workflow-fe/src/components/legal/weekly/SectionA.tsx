import { LegalType, UrgencyLevel } from '../../../types/lf410'

const LEGAL_TYPES = [LegalType.A_ASSET, LegalType.E_ENTITY, LegalType.L_LABOR] as const
const URGENCY_LEVELS = [UrgencyLevel.UT1, UrgencyLevel.UT2, UrgencyLevel.UT3] as const

const LEGAL_TYPE_LABELS: Record<string, string> = {
  [LegalType.A_ASSET]: 'Tài sản',
  [LegalType.E_ENTITY]: 'Pháp nhân',
  [LegalType.L_LABOR]: 'Lao động',
}

interface SectionAProps {
  data?: Record<string, Record<string, number>> | null
}

export function SectionA({ data: rawData }: SectionAProps) {
  const data = rawData ?? {}
  const getCell = (lt: string, ut: string): number => data[lt]?.[ut] ?? 0

  const rowTotal = (lt: string): number =>
    URGENCY_LEVELS.reduce((sum, ut) => sum + getCell(lt, ut), 0)

  const colTotal = (ut: string): number =>
    LEGAL_TYPES.reduce((sum, lt) => sum + getCell(lt, ut), 0)

  const grandTotal = LEGAL_TYPES.reduce((sum, lt) => sum + rowTotal(lt), 0)

  return (
    <div data-testid="section-a">
      <h3 className="font-semibold text-sm mb-2">A. Tổng hợp theo loại × mức độ</h3>
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b text-gray-600">
            <th className="py-1 px-2 text-left">Loại</th>
            <th className="py-1 px-2 text-center">UT1</th>
            <th className="py-1 px-2 text-center">UT2</th>
            <th className="py-1 px-2 text-center">UT3</th>
            <th className="py-1 px-2 text-center font-bold">Tổng</th>
          </tr>
        </thead>
        <tbody>
          {LEGAL_TYPES.map((lt) => (
            <tr key={lt} className="border-b border-gray-100">
              <td className="py-1 px-2">{LEGAL_TYPE_LABELS[lt]}</td>
              {URGENCY_LEVELS.map((ut) => (
                <td key={ut} className="py-1 px-2 text-center" data-testid={`cell-${lt}-${ut}`}>
                  {getCell(lt, ut)}
                </td>
              ))}
              <td className="py-1 px-2 text-center font-semibold" data-testid={`row-total-${lt}`}>
                {rowTotal(lt)}
              </td>
            </tr>
          ))}
          <tr className="border-t-2 font-semibold">
            <td className="py-1 px-2">Tổng cộng</td>
            {URGENCY_LEVELS.map((ut) => (
              <td key={ut} className="py-1 px-2 text-center" data-testid={`col-total-${ut}`}>
                {colTotal(ut)}
              </td>
            ))}
            <td className="py-1 px-2 text-center" data-testid="grand-total">
              {grandTotal}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
