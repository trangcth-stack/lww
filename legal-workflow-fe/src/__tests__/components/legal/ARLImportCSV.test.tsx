import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ARLImportCSV } from '../../../components/legal/arl/ARLImportCSV'

vi.mock('../../../api/legalApi', () => ({
  importARLCsv: vi.fn(),
}))

import { importARLCsv } from '../../../api/legalApi'
const mockImportARLCsv = vi.mocked(importARLCsv)

function createCSVFile(content: string, name = 'rules.csv'): File {
  return new File([content], name, { type: 'text/csv' })
}

const validCSV = `arl_code,arl_group,country_scope,default_pic_id,sla_hours,keyword_match
R01,OVERRIDE,V,EMP001,48,"trademark,IP"
R02,LF1xx,,EMP002,120,`

const quotedCSV = `arl_code,arl_group,country_scope,default_pic_id,sla_hours,keyword_match
R10,OVERRIDE,U,EMP001,72,"patent, copyright, fair use"`

describe('ARLImportCSV — Step 19', () => {
  beforeEach(() => vi.clearAllMocks())

  it('TC-19.1: Import button visible', () => {
    render(<ARLImportCSV onImported={() => {}} />)
    expect(screen.getByTestId('btn-import-csv')).toBeInTheDocument()
  })

  it('TC-19.2: Accepts only .csv', () => {
    render(<ARLImportCSV onImported={() => {}} />)
    const input = screen.getByTestId('csv-file-input') as HTMLInputElement
    expect(input.accept).toBe('.csv')
  })

  it('TC-19.3: Valid CSV → preview table', async () => {
    render(<ARLImportCSV onImported={() => {}} />)
    const input = screen.getByTestId('csv-file-input')
    const file = createCSVFile(validCSV)
    await act(async () => {
      await userEvent.upload(input, file)
    })
    await waitFor(() => {
      expect(screen.getByTestId('csv-preview-table')).toBeInTheDocument()
    })
    expect(screen.getByText('R01')).toBeInTheDocument()
    expect(screen.getByText('R02')).toBeInTheDocument()
  })

  it('TC-19.4: Country mapping displayed', async () => {
    render(<ARLImportCSV onImported={() => {}} />)
    const input = screen.getByTestId('csv-file-input')
    await act(async () => {
      await userEvent.upload(input, createCSVFile(validCSV))
    })
    await waitFor(() => {
      expect(screen.getByTestId('csv-preview-table')).toBeInTheDocument()
    })
    // V → VN mapping shown
    expect(screen.getByText(/VN/)).toBeInTheDocument()
  })

  it('TC-19.5: Confirm calls API', async () => {
    mockImportARLCsv.mockResolvedValue({ imported: 2, skipped: 0, errors: [] })
    const onImported = vi.fn()
    render(<ARLImportCSV onImported={onImported} />)
    const input = screen.getByTestId('csv-file-input')
    await act(async () => {
      await userEvent.upload(input, createCSVFile(validCSV))
    })
    await waitFor(() => {
      expect(screen.getByTestId('btn-confirm-import')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-confirm-import'))
    })
    expect(mockImportARLCsv).toHaveBeenCalled()
  })

  it('TC-19.6: Success shows counts', async () => {
    mockImportARLCsv.mockResolvedValue({ imported: 2, skipped: 0, errors: [] })
    render(<ARLImportCSV onImported={() => {}} />)
    await act(async () => {
      await userEvent.upload(screen.getByTestId('csv-file-input'), createCSVFile(validCSV))
    })
    await waitFor(() => {
      expect(screen.getByTestId('btn-confirm-import')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-confirm-import'))
    })
    await waitFor(() => {
      expect(screen.getByText(/2 imported/)).toBeInTheDocument()
    })
  })

  it('TC-19.7: Partial failure shows errors', async () => {
    mockImportARLCsv.mockResolvedValue({ imported: 1, skipped: 0, errors: [{ row: 2, error: 'Invalid PIC' }] })
    render(<ARLImportCSV onImported={() => {}} />)
    await act(async () => {
      await userEvent.upload(screen.getByTestId('csv-file-input'), createCSVFile(validCSV))
    })
    await waitFor(() => {
      expect(screen.getByTestId('btn-confirm-import')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-confirm-import'))
    })
    await waitFor(() => {
      expect(screen.getByText(/1 lỗi/)).toBeInTheDocument()
    })
  })

  it('TC-19.8: Quoted commas parse (AP TC-18.8)', async () => {
    render(<ARLImportCSV onImported={() => {}} />)
    await act(async () => {
      await userEvent.upload(screen.getByTestId('csv-file-input'), createCSVFile(quotedCSV))
    })
    await waitFor(() => {
      expect(screen.getByTestId('csv-preview-table')).toBeInTheDocument()
    })
    // "patent, copyright, fair use" should be in one cell, not split
    expect(screen.getByText('patent, copyright, fair use')).toBeInTheDocument()
  })

  it('TC-19.9: Cancel closes', async () => {
    render(<ARLImportCSV onImported={() => {}} />)
    await act(async () => {
      await userEvent.upload(screen.getByTestId('csv-file-input'), createCSVFile(validCSV))
    })
    await waitFor(() => {
      expect(screen.getByTestId('csv-preview-table')).toBeInTheDocument()
    })
    await act(async () => {
      await userEvent.click(screen.getByTestId('btn-cancel-import'))
    })
    expect(screen.queryByTestId('csv-preview-table')).not.toBeInTheDocument()
  })
})
