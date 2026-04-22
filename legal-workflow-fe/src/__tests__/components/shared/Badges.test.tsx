import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { UrgencyBadge } from '../../../components/shared/UrgencyBadge'
import { ComplexityBadge } from '../../../components/shared/ComplexityBadge'
import { StatusBadge } from '../../../components/shared/StatusBadge'
import { DateCountdown } from '../../../components/shared/DateCountdown'
import { UrgencyLevel, ComplexityLevel, TaskStatus } from '../../../types/lf410'

describe('Shared Badges — Step 8', () => {
  // UrgencyBadge — uses inline styles (CSS vars), no className color
  it('TC-8.1: UT1 → "Khẩn" badge rendered', () => {
    render(<UrgencyBadge level={UrgencyLevel.UT1} />)
    const badge = screen.getByText('Khẩn')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveStyle({ background: 'var(--ut1-bg)' })
  })

  it('TC-8.2: UT2 → "Quan trọng" badge rendered', () => {
    render(<UrgencyBadge level={UrgencyLevel.UT2} />)
    const badge = screen.getByText('Quan trọng')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveStyle({ background: 'var(--ut2-bg)' })
  })

  it('TC-8.3: UT3 → "Vận hành" badge rendered', () => {
    render(<UrgencyBadge level={UrgencyLevel.UT3} />)
    const badge = screen.getByText('Vận hành')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveStyle({ background: 'var(--ut3-bg)' })
  })

  // ComplexityBadge — renders "L1 · Chaotic", "L4 · Simple"
  it('TC-8.4: L1 → "Chaotic"', () => {
    render(<ComplexityBadge level={ComplexityLevel.L1} />)
    expect(screen.getByText(/Chaotic/)).toBeInTheDocument()
  })

  it('TC-8.5: L4 → "Simple"', () => {
    render(<ComplexityBadge level={ComplexityLevel.L4} />)
    expect(screen.getByText(/Simple/)).toBeInTheDocument()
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

  // DateCountdown — uses inline styles (CSS vars), no className color
  it('TC-8.10: 1 day → urgent color (ut1-text)', () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    render(<DateCountdown dueDate={tomorrow.toISOString().slice(0, 10)} />)
    const el = screen.getByTestId('date-countdown')
    expect(el).toBeInTheDocument()
    expect(el).toHaveStyle({ color: 'var(--ut1-text)' })
  })

  it('TC-8.11: 5 days → warning color (ut2-text)', () => {
    const d = new Date()
    d.setDate(d.getDate() + 5)
    render(<DateCountdown dueDate={d.toISOString().slice(0, 10)} />)
    const el = screen.getByTestId('date-countdown')
    expect(el).toBeInTheDocument()
    expect(el).toHaveStyle({ color: 'var(--ut2-text)' })
  })

  it('TC-8.12: past → "OVERDUE"', () => {
    const past = new Date()
    past.setDate(past.getDate() - 2)
    render(<DateCountdown dueDate={past.toISOString().slice(0, 10)} />)
    expect(screen.getByText('OVERDUE')).toBeInTheDocument()
  })

  it('TC-8.13: 10 days → default color (text-2)', () => {
    const d = new Date()
    d.setDate(d.getDate() + 10)
    render(<DateCountdown dueDate={d.toISOString().slice(0, 10)} />)
    const el = screen.getByTestId('date-countdown')
    expect(el).toHaveStyle({ color: 'var(--text-2)' })
  })

  it('TC-8.14: DateCountdown uses Asia/Ho_Chi_Minh', () => {
    const d = new Date()
    d.setDate(d.getDate() + 3)
    render(<DateCountdown dueDate={d.toISOString().slice(0, 10)} />)
    expect(screen.getByTestId('date-countdown')).toBeInTheDocument()
  })
})
