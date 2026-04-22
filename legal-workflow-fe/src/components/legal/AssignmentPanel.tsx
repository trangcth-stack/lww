import { useState, useEffect } from 'react'
import { submitAssignment, fetchEmployees } from '../../api/legalApi'
import { TaskStatus, UrgencyLevel, ComplexityLevel } from '../../types/lf410'
import type { EMP, TodoItem } from '../../types/lf410'

interface AssignmentPanelProps {
  tsiId: string
  status: TaskStatus
  onAssigned: () => void
  currentUserRole: string
}

const URGENCY_COLORS: Record<string, string> = {
  UT1: 'bg-red-100 text-red-800 border-red-300',
  UT2: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  UT3: 'bg-green-100 text-green-800 border-green-300',
}

export function AssignmentPanel({ tsiId, status, onAssigned }: AssignmentPanelProps) {
  const [urgency, setUrgency] = useState<string>('')
  const [complexity, setComplexity] = useState<string>('')
  const [picId, setPicId] = useState('')
  const [supporterId, setSupporterId] = useState('')
  const [deadline, setDeadline] = useState('')
  const [deadlineError, setDeadlineError] = useState('')
  const [todoList, setTodoList] = useState<TodoItem[]>([])
  const [employees, setEmployees] = useState<EMP[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [nextCode, setNextCode] = useState(1)

  const disabled = status !== TaskStatus.NOT_START

  useEffect(() => {
    fetchEmployees().then(setEmployees).catch(() => {})
  }, [])

  const isValid = picId && urgency && complexity && deadline && !deadlineError

  const handleDeadlineChange = (value: string) => {
    setDeadline(value)
    const today = new Date().toISOString().slice(0, 10)
    if (value < today) {
      setDeadlineError('Không thể chọn ngày trong quá khứ')
    } else {
      setDeadlineError('')
    }
  }

  const handleAddTodo = () => {
    const code = `B${nextCode}`
    setNextCode((n) => n + 1)
    setTodoList((prev) => [...prev, { code, description: '' }])
  }

  const handleDeleteTodo = (index: number) => {
    setTodoList((prev) => prev.filter((_, i) => i !== index))
  }

  const handleTodoDescChange = (index: number, desc: string) => {
    setTodoList((prev) => prev.map((item, i) => (i === index ? { ...item, description: desc } : item)))
  }

  const handleSubmit = async () => {
    if (!isValid || submitting || disabled) return
    setSubmitting(true)
    try {
      await submitAssignment(tsiId, {
        pic_id: picId,
        main_supporter_id: supporterId || undefined,
        urgency_level: urgency as UrgencyLevel,
        complexity_level: complexity as ComplexityLevel,
        due_date: deadline,
        todo_list: todoList,
      })
      onAssigned()
    } catch (e) {
      // handle error
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      data-testid="assignment-panel"
      data-disabled={disabled ? 'true' : 'false'}
      className={`space-y-4 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <h3 className="font-medium text-sm">Phân công</h3>

      {/* Urgency */}
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Mức độ khẩn</label>
        <div className="flex gap-2">
          {Object.values(UrgencyLevel).map((ut) => (
            <button
              key={ut}
              data-testid={`urgency-${ut}`}
              onClick={() => setUrgency(ut)}
              className={`px-3 py-1 rounded text-xs font-medium border ${
                urgency === ut
                  ? URGENCY_COLORS[ut]
                  : 'bg-white text-gray-500 border-gray-300'
              }`}
            >
              {ut}
            </button>
          ))}
        </div>
      </div>

      {/* Complexity */}
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Độ phức tạp</label>
        <div className="flex gap-2">
          {Object.values(ComplexityLevel).map((l) => (
            <button
              key={l}
              data-testid={`complexity-${l}`}
              onClick={() => setComplexity(l)}
              className={`px-3 py-1 rounded text-xs font-medium border ${
                complexity === l
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-500 border-gray-300'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* PIC */}
      <div>
        <label className="text-xs text-gray-500 mb-1 block">PIC *</label>
        <select
          data-testid="assign-pic"
          value={picId}
          onChange={(e) => setPicId(e.target.value)}
          className="w-full border rounded px-2 py-1 text-sm"
        >
          <option value="">-- Chọn --</option>
          {employees.map((e) => (
            <option key={e.emp_id} value={e.emp_id}>{e.emp_name}</option>
          ))}
        </select>
      </div>

      {/* Main Supporter */}
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Main Supporter</label>
        <select
          data-testid="assign-supporter"
          value={supporterId}
          onChange={(e) => setSupporterId(e.target.value)}
          className="w-full border rounded px-2 py-1 text-sm"
        >
          <option value="">-- Không --</option>
          {employees.map((e) => (
            <option key={e.emp_id} value={e.emp_id}>{e.emp_name}</option>
          ))}
        </select>
      </div>

      {/* Deadline */}
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Deadline *</label>
        <input
          data-testid="assign-deadline"
          type="date"
          value={deadline}
          onChange={(e) => handleDeadlineChange(e.target.value)}
          onBlur={() => handleDeadlineChange(deadline)}
          className="w-full border rounded px-2 py-1 text-sm"
        />
        {deadlineError && <p className="text-red-500 text-xs mt-1">{deadlineError}</p>}
      </div>

      {/* Todo List */}
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Todo List</label>
        {todoList.map((item, i) => (
          <div key={item.code} className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono w-6">{item.code}</span>
            <input
              data-testid={`todo-desc-${i}`}
              value={item.description}
              onChange={(e) => handleTodoDescChange(i, e.target.value)}
              className="flex-1 border rounded px-2 py-1 text-sm"
              placeholder="Mô tả"
            />
            <button
              data-testid={`btn-delete-todo-${i}`}
              onClick={() => handleDeleteTodo(i)}
              className="text-red-500 text-xs hover:text-red-700"
            >
              🗑️
            </button>
          </div>
        ))}
        <button
          data-testid="btn-add-todo"
          onClick={handleAddTodo}
          className="text-blue-600 text-xs mt-1 hover:underline"
        >
          + Thêm mục
        </button>
      </div>

      {/* Submit */}
      <button
        data-testid="btn-submit-assignment"
        onClick={handleSubmit}
        disabled={!isValid || submitting}
        className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium disabled:opacity-50"
      >
        {submitting ? 'Đang xử lý...' : 'Xác nhận phân công'}
      </button>
    </div>
  )
}
