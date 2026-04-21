import React, { useState, useEffect } from 'react'
import { ingestTask, fetchTST } from '../../api/legalApi'
import { LegalType, RequestChannel } from '../../types/lf410'
import type { IngestTaskPayload, IngestTaskResponse } from '../../types/lf410'

interface TaskIngestDialogProps {
  open: boolean
  onClose: () => void
  onSuccess: (result: IngestTaskResponse) => void
}

const CHANNELS = [
  { value: 'DISCORD', label: 'Discord' },
  { value: 'ZALO', label: 'Zalo' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'MEETING', label: 'Họp' },
  { value: 'IN_PERSON', label: 'Trực tiếp' },
  { value: 'AUTO', label: 'Auto' },
]

const fieldStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  borderRadius: 6,
  border: '1px solid var(--border)',
  background: 'var(--s0)',
  color: 'var(--text-1)',
  fontSize: 13,
  fontFamily: 'var(--font-body)',
  outline: 'none',
  marginTop: 4,
  transition: 'border-color 0.12s',
}

const labelStyle: React.CSSProperties = {
  fontSize: 11.5,
  fontWeight: 500,
  color: 'var(--text-2)',
  fontFamily: 'var(--font-body)',
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  )
}

export function TaskIngestDialog({ open, onClose, onSuccess }: TaskIngestDialogProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [goal, setGoal] = useState('')
  const [tstId, setTstId] = useState('')
  const [legalType, setLegalType] = useState('')
  const [requestChannel, setRequestChannel] = useState('')
  const [requestedBy, setRequestedBy] = useState('')
  const [source, setSource] = useState('HUMAN')
  const [titleError, setTitleError] = useState('')
  const [tstOptions, setTstOptions] = useState<Array<{ tst_id: string; name: string }>>([])
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<IngestTaskResponse | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      fetchTST(2).then(setTstOptions).catch(() => {})
    }
  }, [open])

  if (!open) return null

  const isValid = title.length >= 5 && tstId && legalType && requestChannel && source
  const showTitleError = titleError && title.length > 0 && title.length < 5

  const handleTitleBlur = () => {
    if (title.length > 0 && title.length < 5) {
      setTitleError('Tiêu đề cần ít nhất 5 ký tự')
    } else {
      setTitleError('')
    }
  }

  const handleSubmit = async () => {
    if (!isValid || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const payload: IngestTaskPayload = {
        title,
        description: description || undefined,
        goal: goal || undefined,
        tst_id: tstId,
        legal_type: legalType as LegalType,
        request_channel: requestChannel as RequestChannel,
        requested_by_external: requestedBy || undefined,
        source: source as 'HUMAN' | 'BOT_DISCORD',
      }
      const res = await ingestTask(payload)
      setResult(res)
      onSuccess(res)
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Lỗi khi tạo task')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'oklch(0.10 0.010 89 / 0.40)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 50,
    }}>
      <div
        data-testid="ingest-dialog"
        style={{
          background: 'var(--s0)',
          borderRadius: 12,
          boxShadow: '0 8px 40px oklch(0.10 0.010 89 / 0.16)',
          padding: '24px',
          width: '100%',
          maxWidth: 440,
          border: '1px solid var(--border)',
        }}
      >
        <h2 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 18,
          fontWeight: 700,
          color: 'var(--text-0)',
          margin: '0 0 20px',
        }}>
          Nhập task mới
        </h2>

        {result ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <div style={{
              width: 44, height: 44,
              background: 'var(--ut3-bg)',
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 12px',
              fontSize: 20,
            }}>
              ✓
            </div>
            <p style={{ fontWeight: 600, color: 'var(--ut3-text)', fontSize: 14, margin: 0 }}>
              Task {result.task_code_display} đã tạo thành công
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Field label="Tiêu đề *">
              <input
                data-testid="field-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleTitleBlur}
                style={fieldStyle}
                placeholder="Mô tả ngắn gọn nội dung task"
              />
              {showTitleError && (
                <p style={{ fontSize: 11.5, color: 'var(--ut1-text)', marginTop: 4 }}>{titleError}</p>
              )}
            </Field>

            <Field label="Mô tả">
              <textarea
                data-testid="field-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                style={{ ...fieldStyle, resize: 'vertical' }}
              />
            </Field>

            <Field label="Mục tiêu">
              <textarea
                data-testid="field-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                rows={2}
                style={{ ...fieldStyle, resize: 'vertical' }}
              />
            </Field>

            <Field label="Loại task *">
              <select
                data-testid="field-tst"
                value={tstId}
                onChange={(e) => setTstId(e.target.value)}
                style={fieldStyle}
              >
                <option value="">-- Chọn --</option>
                {tstOptions.map((t) => (
                  <option key={t.tst_id} value={t.tst_id}>{t.name}</option>
                ))}
              </select>
            </Field>

            <Field label="Legal Type *">
              <select
                data-testid="field-legal-type"
                value={legalType}
                onChange={(e) => setLegalType(e.target.value)}
                style={fieldStyle}
              >
                <option value="">-- Chọn --</option>
                <option value="A_ASSET">A — Tài sản</option>
                <option value="E_ENTITY">E — Pháp nhân</option>
                <option value="L_LABOR">L — Lao động</option>
              </select>
            </Field>

            <Field label="Kênh nhận *">
              <select
                data-testid="field-request-channel"
                value={requestChannel}
                onChange={(e) => setRequestChannel(e.target.value)}
                style={fieldStyle}
              >
                <option value="">-- Chọn --</option>
                {CHANNELS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </Field>

            <Field label="Người yêu cầu (bên ngoài)">
              <input
                data-testid="field-requested-by"
                value={requestedBy}
                onChange={(e) => setRequestedBy(e.target.value)}
                style={fieldStyle}
                placeholder="Tên hoặc email"
              />
            </Field>

            <Field label="Nguồn *">
              <select
                data-testid="field-source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                style={fieldStyle}
              >
                <option value="HUMAN">HUMAN</option>
                <option value="BOT_DISCORD">BOT_DISCORD</option>
              </select>
            </Field>

            {error && (
              <p style={{ fontSize: 13, color: 'var(--ut1-text)', background: 'var(--ut1-bg)', padding: '8px 12px', borderRadius: 6, margin: 0 }}>
                {error}
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button
                data-testid="btn-cancel-ingest"
                onClick={onClose}
                style={{
                  padding: '8px 16px',
                  borderRadius: 7,
                  border: '1px solid var(--border)',
                  background: 'var(--s0)',
                  color: 'var(--text-2)',
                  fontSize: 13,
                  fontFamily: 'var(--font-body)',
                  cursor: 'pointer',
                }}
              >
                Hủy
              </button>
              <button
                data-testid="btn-submit-ingest"
                onClick={handleSubmit}
                disabled={!isValid || submitting}
                style={{
                  padding: '8px 20px',
                  borderRadius: 7,
                  border: 'none',
                  background: isValid && !submitting ? 'var(--brand)' : 'var(--s3)',
                  color: isValid && !submitting ? '#fff' : 'var(--text-3)',
                  fontSize: 13,
                  fontWeight: 500,
                  fontFamily: 'var(--font-body)',
                  cursor: isValid && !submitting ? 'pointer' : 'not-allowed',
                  transition: 'opacity 0.12s',
                }}
              >
                {submitting ? 'Đang tạo...' : 'Nhập task'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
