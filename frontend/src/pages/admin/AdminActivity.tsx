import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, PageLoader, EmptyState } from '@/components/ui';
import { formatDateTime } from '@/utils/format';

interface ActivityLog { id: number; user_id: number | null; user_name: string | null; action: string; entity: string | null; entity_id: number | null; meta: unknown; created_at: string }

export default function AdminActivity() {
  const { data, isLoading } = useQuery<{ data: ActivityLog[] }>({ queryKey: ['admin-activity'], queryFn: () => adminApi.activity() });
  const logs = data?.data ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">บันทึกการใช้งาน</h1>
      {isLoading ? (
        <PageLoader />
      ) : logs.length === 0 ? (
        <EmptyState icon="📜" title="ยังไม่มีบันทึก" />
      ) : (
        <Card className="p-0">
          <div className="max-h-[70vh] divide-y divide-gray-50 overflow-y-auto">
            {logs.map((l) => (
              <div key={l.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm text-ink">
                    <span className="font-semibold">{l.user_name ?? 'ระบบ'}</span>
                    <span className="ml-2 font-mono text-xs text-gray-500">{l.action}</span>
                  </p>
                  <p className="text-xs text-gray-400">{l.entity ? `${l.entity}#${l.entity_id ?? ''}` : ''} {l.meta ? JSON.stringify(l.meta) : ''}</p>
                </div>
                <span className="whitespace-nowrap text-xs text-gray-400">{formatDateTime(l.created_at)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}