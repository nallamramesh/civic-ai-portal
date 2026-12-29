import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { SuperAdminShell } from './SuperAdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, SelectNative } from '@/components/ui/form-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ALL_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS } from '@/lib/constants';
import { adminCreateSchema } from '@/lib/validators';
import { createAdminViaFunction, listAdmins, updateEmployeeViaFunction } from '@/services/adminService';
import { listDistricts } from '@/services/geoService';
import { extractErrorMessage, getRoleLabel } from '@/lib/utils';
import type { District, UserProfile } from '@/types';
import type { z } from 'zod';

type AdminValues = z.infer<typeof adminCreateSchema>;

export function SuperAdminAdminsPage() {
  const [admins, setAdmins] = useState<UserProfile[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedPerms, setSelectedPerms] = useState<string[]>(DEFAULT_ROLE_PERMISSIONS.admin);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AdminValues>({
    resolver: zodResolver(adminCreateSchema),
    defaultValues: { permissions: DEFAULT_ROLE_PERMISSIONS.admin, districtId: '' },
  });

  const loadAll = async () => {
    const [a, d] = await Promise.all([listAdmins(), listDistricts()]);
    setAdmins(a);
    setDistricts(d);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const togglePerm = (key: string) => {
    const next = selectedPerms.includes(key)
      ? selectedPerms.filter((p) => p !== key)
      : [...selectedPerms, key];
    setSelectedPerms(next);
    setValue('permissions', next);
  };

  const onCreate = async (values: AdminValues) => {
    try {
      await createAdminViaFunction({ ...values, permissions: selectedPerms });
      toast.success(`Administrator ${values.fullName} created.`);
      setOpen(false);
      reset();
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const toggleAccount = async (admin: UserProfile) => {
    if (admin.role === 'super_admin') {
      toast.error('Super Administrator accounts cannot be deactivated here.');
      return;
    }
    const next = admin.accountStatus === 'active' ? 'inactive' : 'active';
    try {
      await updateEmployeeViaFunction({ uid: admin.uid, accountStatus: next });
      toast.success(`${admin.fullName} marked ${next}.`);
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <SuperAdminShell>
      <PageHeader
        title="Administrator Accounts"
        description="Provision Administrator accounts with scoped permissions securely via Cloud Functions. Zero hardcoded credentials."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4" /> Create Administrator</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Provision New Administrator</DialogTitle>
                <DialogDescription>Assign specific administrative permissions to this account.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Full Name *</Label>
                    <Input {...register('fullName')} />
                    {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>Admin ID *</Label>
                    <Input {...register('employeeId')} placeholder="ADM-001" />
                  </div>
                  <div className="space-y-1">
                    <Label>Email *</Label>
                    <Input type="email" {...register('email')} />
                  </div>
                  <div className="space-y-1">
                    <Label>Mobile Number *</Label>
                    <Input {...register('mobileNumber')} />
                  </div>
                  <div className="space-y-1">
                    <Label>Password (min 10 chars) *</Label>
                    <Input type="password" {...register('password')} />
                  </div>
                  <div className="space-y-1">
                    <Label>Scoped District (optional)</Label>
                    <SelectNative {...register('districtId')}>
                      <option value="">All Districts</option>
                      {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </SelectNative>
                  </div>
                </div>

                <div className="space-y-2 border-t border-border pt-3">
                  <Label>Assigned Permissions</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_PERMISSIONS.filter((p) => p.group !== 'Super Admin').map((perm) => (
                      <label key={perm.key} className="flex items-center gap-2 rounded border border-border px-2.5 py-2 text-xs cursor-pointer hover:bg-muted/50">
                        <input
                          type="checkbox"
                          checked={selectedPerms.includes(perm.key)}
                          onChange={() => togglePerm(perm.key)}
                          className="accent-navy-900"
                        />
                        <span>{perm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Creating…' : 'Create Admin'}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <Card>
        <CardContent className="p-0">
          {admins.length === 0 ? (
            <div className="p-6">
              <EmptyState title="No administrators found" description="Use the bootstrap CLI script for the initial Super Admin, then create Administrators here." />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name &amp; Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins.map((a) => (
                  <TableRow key={a.uid}>
                    <TableCell className="font-mono text-xs">{a.employeeId || '—'}</TableCell>
                    <TableCell>
                      <p className="font-medium text-navy-900">{a.fullName}</p>
                      <p className="text-xs text-muted-foreground">{a.email}</p>
                    </TableCell>
                    <TableCell><Badge variant={a.role === 'super_admin' ? 'default' : 'secondary'}>{getRoleLabel(a.role)}</Badge></TableCell>
                    <TableCell>{a.districtName || 'All Districts'}</TableCell>
                    <TableCell><Badge variant={a.accountStatus === 'active' ? 'success' : 'destructive'}>{a.accountStatus}</Badge></TableCell>
                    <TableCell className="text-right">
                      {a.role !== 'super_admin' && (
                        <Button size="sm" variant="outline" onClick={() => toggleAccount(a)}>
                          {a.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </SuperAdminShell>
  );
}
