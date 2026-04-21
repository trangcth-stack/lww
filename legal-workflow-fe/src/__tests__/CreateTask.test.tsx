import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CreateTaskPage } from '../pages/CreateTaskPage'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: { request: { use: vi.fn() } },
    defaults: { headers: { 'Content-Type': 'application/json' } },
  },
}))

describe('CreateTaskPage', () => {
  it('renders form with TST L1 select', () => {
    render(
      <MemoryRouter>
        <CreateTaskPage />
      </MemoryRouter>
    )

    const select = screen.getByTestId('select-tst-l1')
    expect(select).toBeInTheDocument()
    expect(select.tagName).toBe('SELECT')

    // Verify options exist
    expect(screen.getByText(/Copyright/)).toBeInTheDocument()
    expect(screen.getByText(/Trademark/)).toBeInTheDocument()
    expect(screen.getByText(/Policy/)).toBeInTheDocument()
    expect(screen.getByText(/Contract/)).toBeInTheDocument()
  })

  it('title input exists', () => {
    render(
      <MemoryRouter>
        <CreateTaskPage />
      </MemoryRouter>
    )

    const input = screen.getByTestId('input-title')
    expect(input).toBeInTheDocument()
    expect(input.tagName).toBe('INPUT')
    expect(input).toHaveAttribute('type', 'text')
  })

  it('submit button exists', () => {
    render(
      <MemoryRouter>
        <CreateTaskPage />
      </MemoryRouter>
    )

    const button = screen.getByTestId('submit-button')
    expect(button).toBeInTheDocument()
    expect(button).toHaveTextContent('Create Task')
  })

  it('form has basic structure', () => {
    render(
      <MemoryRouter>
        <CreateTaskPage />
      </MemoryRouter>
    )

    // CreateTaskPage renders TST select + title input + submit button
    expect(screen.getByTestId('select-tst-l1')).toBeInTheDocument()
    expect(screen.getByTestId('input-title')).toBeInTheDocument()
    expect(screen.getByTestId('submit-button')).toBeInTheDocument()
  })
})
