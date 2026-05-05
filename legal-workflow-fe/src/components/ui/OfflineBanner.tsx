export function OfflineBanner() {
  return (
    <div className="flex items-center px-4 py-3 rounded-xl text-[13px]" style={{ background: '#FFF0D1', color: '#92400E', gap: 8 }}>
      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>
      <span className="font-medium">Chế độ offline</span>
      <span>— Đang hiển thị dữ liệu được lưu trong bộ nhớ đệm. Kết nối backend không khả dụng.</span>
    </div>
  )
}
