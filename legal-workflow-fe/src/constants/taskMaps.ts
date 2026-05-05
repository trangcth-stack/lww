export const TYPE_MAP: Record<string, {label: string; color: string; bg: string; icon: string}> = {
  'Trademark Check':  { label: 'Trademark',      color: '#0052CC', bg: '#E8F0FF', icon: 'TM' },
  'Copyright Check':  { label: 'Copyright',      color: '#6554C0', bg: '#EAE6FF', icon: 'CR' },
  'Contract Review':  { label: 'Hợp đồng',       color: '#FF8B00', bg: '#FFF7E6', icon: 'CT' },
  'Policy Review':    { label: 'Policy Review',  color: '#00875A', bg: '#E3FCEF', icon: 'PP' },
  'Privacy Policy':   { label: 'Privacy Policy', color: '#00875A', bg: '#E3FCEF', icon: 'PP' },
  'Terms of Service': { label: 'Terms of Use',   color: '#00875A', bg: '#E3FCEF', icon: 'TOS' },
}

export const STATUS_MAP: Record<string, {label: string; color: string; bg: string; dot: string}> = {
  PENDING:     { label: 'Chờ xử lý',    color: '#974F0C', bg: '#FFF7E6', dot: '#FFAB00' },
  IN_PROGRESS: { label: 'Đang xử lý',   color: '#0052CC', bg: '#E8F0FF', dot: '#0065FF' },
  SUBMITTED:   { label: 'Đã gửi duyệt', color: '#403294', bg: '#EAE6FF', dot: '#6554C0' },
  APPROVED:    { label: 'Đã duyệt',     color: '#006644', bg: '#E3FCEF', dot: '#36B37E' },
  COMPLETED:   { label: 'Đã duyệt',     color: '#006644', bg: '#E3FCEF', dot: '#36B37E' },
  REJECTED:    { label: 'Từ chối',      color: '#BF2600', bg: '#FFEBE6', dot: '#FF5630' },
  CANCELLED:   { label: 'Đã hủy',       color: '#5E6C84', bg: '#F4F5F7', dot: '#97A0AF' },
}

export const getTypeInfo = (t: any) =>
  TYPE_MAP[t.tst_l1_name] || { label: t.tst_l1_name || 'Khác', color: '#5E6C84', bg: '#F4F5F7', icon: '?' }

export function getEffectiveStatus(task: any): string {
  return task.status || 'PENDING'
}
