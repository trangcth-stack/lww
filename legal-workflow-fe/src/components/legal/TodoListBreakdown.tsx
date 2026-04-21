import { useState } from 'react'
import { updateTask } from '../../api/legalApi'
import type { TodoItem } from '../../types/lf410'

interface TodoListBreakdownProps {
  tsiId: string
  todoList: TodoItem[] | null | undefined
  userRole: string
  isPic: boolean
}

export function TodoListBreakdown({ tsiId, todoList, userRole, isPic }: TodoListBreakdownProps) {
  const [items, setItems] = useState<TodoItem[]>(todoList ?? [])

  if (!todoList || todoList.length === 0) return null

  const canEdit = isPic || userRole === 'LEGAL_MANAGER'
  const checked = items.filter((t) => t.checked).length
  const total = items.length

  const handleToggle = async (index: number) => {
    if (!canEdit) return
    const updated = items.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    )
    // Optimistic update
    setItems(updated)
    try {
      await updateTask(tsiId, { todo_list: updated } as any)
    } catch (e) {
      // Rollback
      setItems(todoList ?? [])
    }
  }

  return (
    <div data-testid="todo-breakdown" className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-sm">Todo List</h3>
        <span className="text-xs font-medium text-gray-500">{checked}/{total}</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-1.5">
        <div
          className="bg-blue-600 h-1.5 rounded-full transition-all"
          style={{ width: `${total > 0 ? (checked / total) * 100 : 0}%` }}
        />
      </div>
      {items.map((item, i) => (
        <label key={item.code} className="flex items-center gap-2 text-sm">
          <input
            data-testid={`todo-check-${i}`}
            type="checkbox"
            checked={item.checked ?? false}
            onChange={() => handleToggle(i)}
            disabled={!canEdit}
          />
          <span className="font-mono text-xs text-gray-500">{item.code}</span>
          <span>{item.description}</span>
        </label>
      ))}
    </div>
  )
}
