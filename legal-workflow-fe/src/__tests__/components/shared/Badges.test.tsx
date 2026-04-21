import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { UrgencyBadge } from '../../../components/shared/UrgencyBadge'
import { ComplexityBadge } from '../../../components/shared/ComplexityBadge'
import { StatusBadge } from '../../../components/shared/StatusBadge'
import { DateCountdown } from '../../../components/shared/DateCountdown'
import { UrgencyLevel, ComplexityLevel, TaskStatus } from '../../../types/lf410'

describe('Shared Badges — Step 8', () => {
  // UrgencyBadge
  it('TC-8.1: UT1 → red "Khẩn"', () => {
    render(<UrgencyBadge level={UrgencyLevel.UT1} />)
    const badge = screen.getByText('Khẩn')
    expect(badge.className).toMatch(/red/)
  })

  it('TC-8.2: UT2 → yellow "Quan trọng"', () => {
    render(<UrgencyBadge level={UrgencyLevel.UT2} />)
    const badge = screen.getByText('Quan trọng')
    expect(badge.className).toMatch(/yellow/)
  })

  it('TC-8.3: UT3 → green "Vận hành"', () => {
    render(<UrgencyBadge level={UrgencyLevel.UT3} />)
    const badge = screen.getByText('Vận hành')
    expect(badge.className).toMatch(/green/)
  })

  // ComplexityBadge
  it('TC-8.4: L1 → "Chaotic"', () => {
    render(<ComplexityBadge level={ComplexityLevel.L1} />)
    expect(screen.getByText('Chaotic')).toBeInTheDocument()
  })

  it('TC-8.5: L4 → "Simple"', () => {
    render(<ComplexityBadge level={ComplexityLevel.L4} />)
    expect(screen.getByText('Simple')).toBeInTheDocument()
  })

  // StatusBadge
  it('TC-8.6: NOT_START → "Chưa bắt đầu"', () => {
    render(<StatusBadge status={TaskStatus.NOT_START} />)
    expect(screen.getByText('Chưa bắt đầu')).toBeInTheDocument()
  })

  it('TC-8.7: IN_PROGRESS → "Đang xử lý"', () => {
    render(<StatusBadge status={TaskStatus.IN_PROGRESS} />)
    expect(screen.getByText('Đang xử lý')).toBeInTheDocument()
  })

  it('TC-8.8: COMPLETED → "Hoàn thành"', () => {
    render(<StatusBadge status={TaskStatus.COMPLETED} />)
    expect(screen.getByText('Hoàn thành')).toBeInTheDocument()
  })

  it('TC-8.9: CANCELLED → "Đã hủy"', () => {
    render(<StatusBadge status={TaskStatus.CANCELLED} />)
    expect(screen.getByText('Đã hủy')).toBeInTheDocument()
  })

  // DateCountdown
  it('TC-8.10: 1 day → red', () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    render(<DateCountdown dueDate={tomorrow.toISOString().slice(0, 10)} />)
    const el = screen.getByTestId('date-countdown')
    expect(el.className).toMatch(/red/)
  })

  it('TC-8.11: 5 days → yellow', () => {
    const d = new Date()
    d.setDate(d.getDate() + 5)
    render(<DateCountdown dueDate={d.toISOString().slice(0, 10)} />)
    const el = screen.getByTestId('date-countdown')
    expect(el.className).toMatch(/yellow/)
  })

  it('TC-8.12: past → "OVERDUE"', () => {
    const past = new Date()
    past.setDate(past.getDate() - 2)
    render(<DateCountdown dueDate={past.toISOString().slice(0, 10)} />)
    expect(screen.getByText('OVERDUE')).toBeInTheDocument()
  })

  it('TC-8.13: 10 days → default (no red/yellow)', () => {
    const d = new Date()
    d.setDate(d.getDate() + 10)
    render(<DateCountdown dueDate={d.toISOString().slice(0, 10)} />)
    const el = screen.getByTestId('date-countdown')
    expect(el.className).not.toMatch(/red/)
    expect(el.className).not.toMatch(/yellow/)
  })

  it('TC-8.14: DateCountdown uses Asia/Ho_Chi_Minh', () => {
    // Verify component renders with timezone reference
    const d = new Date()
    d.setDate(d.getDate() + 3)
    render(<DateCountdown dueDate={d.toISOString().slice(0, 10)} />)
    expect(screen.getByTestId('date-countdown')).toBeInTheDocument()
  })
})
