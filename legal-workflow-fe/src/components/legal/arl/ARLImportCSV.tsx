import { useState, useRef } from 'react'
import Papa from 'papaparse'
import { importARLCsv } from '../../../api/legalApi'
import type { ARLImportResponse } from '../../../types/lf410'

interface ARLImportCSVProps {
  onImported: () => void
}

const COUNTRY_MAP: Record<string, string> = {
  U: 'US',
  V: 'VN',
  S: 'SG',
  B: 'CROSS_BORDER',
  C: 'FOUNDER',
  '': 'ANY',
}

interface ParsedRow {
  arl_code: string
  arl_group: string
  country_scope: string
  default_pic_id: string
  sla_hours: string
  keyword_match: string
  [key: string]: string
}

export function ARLImportCSV({ onImported }: ARLImportCSVProps) {
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [showPreview, setShowPreview] = useState(false)
  const [result, setResult] = useState<ARLImportResponse | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    fileRef.current = file
    Papa.parse<ParsedRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setRows(results.data)
        setShowPreview(true)
        setResult(null)
      },
    })
  }

  const mapCountry = (raw: string): string => {
    return COUNTRY_MAP[raw?.trim() ?? ''] ?? raw
  }

  const handleConfirm = async () => {
    if (!fileRef.current) return
    setUploading(true)
    try {
      const res = await importARLCsv(fileRef.current)
      setResult(res)
      if (res.errors.length === 0) {
        onImported()
      }
    } catch { /* ignore */ } finally {
      setUploading(false)
    }
  }

  const handleCancel = () => {
    setShowPreview(false)
    setRows([])
    setResult(null)
    fileRef.current = null
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="mt-4">
      <div className="flex items-center gap-3">
        <button
          data-testid="btn-import-csv"
          onClick={() => inputRef.current?.click()}
          className="px-3 py-1.5 text-sm border rounded hover:bg-gray-50"
        >
          Import CSV
        </button>
        <input
          ref={inputRef}
          data-testid="csv-file-input"
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {showPreview && rows.length > 0 && (
        <div className="mt-4">
          <div className="overflow-x-auto">
            <table data-testid="csv-preview-table" className="w-full text-sm border">
              <thead>
                <tr className="bg-gray-50 border-b text-left">
                  <th className="py-1 px-2">arl_code</th>
                  <th className="py-1 px-2">arl_group</th>
                  <th className="py-1 px-2">country_scope</th>
                  <th className="py-1 px-2">default_pic_id</th>
                  <th className="py-1 px-2">sla_hours</th>
                  <th className="py-1 px-2">keyword_match</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="py-1 px-2">{row.arl_code}</td>
                    <td className="py-1 px-2">{row.arl_group}</td>
                    <td className="py-1 px-2">
                      {mapCountry(row.country_scope)}
                      {COUNTRY_MAP[row.country_scope?.trim() ?? ''] && row.country_scope?.trim() && (
                        <span className="text-gray-400 text-xs ml-1">({row.country_scope})</span>
                      )}
                    </td>
                    <td className="py-1 px-2">{row.default_pic_id}</td>
                    <td className="py-1 px-2">{row.sla_hours}</td>
                    <td className="py-1 px-2">{row.keyword_match}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result && (
            <div className={`mt-3 text-sm ${result.errors.length > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {result.imported} imported
              {result.skipped > 0 && `, ${result.skipped} skipped`}
              {result.errors.length > 0 && `, ${result.errors.length} lỗi`}
            </div>
          )}

          <div className="flex gap-2 mt-3">
            <button
              data-testid="btn-cancel-import"
              onClick={handleCancel}
              className="px-4 py-2 text-sm border rounded hover:bg-gray-50"
            >
              Hủy
            </button>
            <button
              data-testid="btn-confirm-import"
              onClick={handleConfirm}
              disabled={uploading}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {uploading ? 'Đang import...' : 'Xác nhận import'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
