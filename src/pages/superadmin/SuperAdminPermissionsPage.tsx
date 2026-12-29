import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { SuperAdminShell } from './SuperAdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ALL_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS } from '@/lib/constants';
import { fetchRolePermissions, saveRolePermissionsViaFunction } from '@/services/adminService';
import { extractErrorMessage, getRoleLabel } from '@/lib/utils';
import type { UserRole } from '@/types';

const CONFIGURABLE_ROLES: UserRole[] = ['citizen', 'employee', 'admin'];

export function SuperAdminPermissionsPage() {
  const [matrix, setMatrix] = useState<Record<UserRole, string[]>>({ ...DEFAULT_ROLE_PERMISSIONS });
  const [savingRole, setSavingRole] = useState<string | null>(null);

  useEffect(() => {
    fetchRolePermissions().then((configs) => {
      if (configs.length === 0) return;
      setMatrix((prev) => {
        const next = { ...prev };
        for (const c of configs) {
          if (c.role && Array.isArray(c.permissions)) {
            next[c.role] = c.permissions;
          }
        }
        return next;
      });
    });
  }, []);

  const toggle = (role: UserRole, key: string) => {
    setMatrix((prev) => ({
      ...prev,
      [role]: prev[role].includes(key)
        ? prev[role].filter((p) => p !== key)
        : [...prev[role], key],
    }));
  };

  const saveRole = async (role: UserRole) => {
    setSavingRole(role);
    try {
      await saveRolePermissionsViaFunction(role, matrix[role]);
      toast.success(`Saved permissions for ${getRoleLabel(role)}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingRole(null);
    }
  };

  return (
    <SuperAdminShell>
      <PageHeader
        title="Role Permissions Matrix"
        description="Manage granular permission policies persisted via secure Cloud Functions."
      />

      <div className="space-y-6">
        {CONFIGURABLE_ROLES.map((role) => (
          <Card key={role}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">{getRoleLabel(role)}</CardTitle>
                <CardDescription>{matrix[role].length} permissions enabled</CardDescription>
              </div>
              <Button size="sm" onClick={() => saveRole(role)} disabled={savingRole === role}>
                <Save className="h-4 w-4" />
                {savingRole === role ? 'Saving…' : 'Save Role'}
              </Button>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {ALL_PERMISSIONS.filter((p) => p.group !== 'Super Admin').map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs cursor-pointer hover:bg-muted/40"
                >
                  <input
                    type="checkbox"
                    checked={matrix[role].includes(perm.key)}
                    onChange={() => toggle(role, perm.key)}
                    className="accent-navy-900"
                  />
                  <span>{perm.label}</span>
                </label>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </SuperAdminShell>
  );
}
