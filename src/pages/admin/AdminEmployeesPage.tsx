import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Search, UserCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from './AdminShell';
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
import { employeeCreateSchema } from '@/lib/validators';
import { createEmployeeViaFunction, listEmployees, updateEmployeeViaFunction } from '@/services/adminService';
import {
  listDepartments,
  listDesignations,
  listDistricts,
  listMandals,
  listVillages,
  listWards,
} from '@/services/geoService';
import { extractErrorMessage } from '@/lib/utils';
import type {
  Department,
  Designation,
  District,
  Mandal,
  UserProfile,
  Village,
  Ward,
} from '@/types';
import type { z } from 'zod';

type EmpValues = z.infer<typeof employeeCreateSchema>;

export function AdminEmployeesPage() {
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [mandals, setMandals] = useState<Mandal[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EmpValues>({ resolver: zodResolver(employeeCreateSchema) });

  const districtId = watch('districtId');
  const mandalId = watch('mandalId');
  const villageId = watch('villageId');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [emp, dept, desig, dist] = await Promise.all([
        listEmployees(),
        listDepartments(),
        listDesignations(),
        listDistricts(),
      ]);
      setEmployees(emp);
      setDepartments(dept.filter((d) => d.active));
      setDesignations(desig.filter((d) => d.active));
      setDistricts(dist.filter((d) => d.active));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (!districtId) return;
    listMandals(districtId).then((m) => setMandals(m.filter((x) => x.active)));
  }, [districtId]);

  useEffect(() => {
    if (!mandalId) return;
    listVillages(mandalId).then((v) => setVillages(v.filter((x) => x.active)));
  }, [mandalId]);

  useEffect(() => {
    if (!villageId) return;
    listWards(villageId).then((w) => setWards(w.filter((x) => x.active)));
  }, [villageId]);

  const onCreate = async (values: EmpValues) => {
    try {
      await createEmployeeViaFunction(values);
      toast.success(`Employee account created for ${values.fullName}`);
      setOpen(false);
      reset();
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const toggleStatus = async (emp: UserProfile) => {
    const next = emp.accountStatus === 'active' ? 'inactive' : 'active';
    try {
      await updateEmployeeViaFunction({ uid: emp.uid, accountStatus: next });
      toast.success(`${emp.fullName} marked ${next}.`);
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const filtered = employees.filter((e) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      e.fullName.toLowerCase().includes(q) ||
      (e.employeeId || '').toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      (e.designationName || '').toLowerCase().includes(q)
    );
  });

  return (
    <AdminShell>
      <PageHeader
        title="Government Employees"
        description="Provision official accounts securely via Cloud Functions, assign designations, and manage jurisdiction access."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Add Employee
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Provision Government Employee Account</DialogTitle>
                <DialogDescription>
                  Creates the Firebase Auth user, sets server-verified custom claims, and writes the profile document.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Full Name *</Label>
                    <Input {...register('fullName')} placeholder="Officer full name" />
                    {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>Employee ID *</Label>
                    <Input {...register('employeeId')} placeholder="EMP-1001" />
                    {errors.employeeId && <p className="text-xs text-destructive">{errors.employeeId.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>Official Email *</Label>
                    <Input type="email" {...register('email')} placeholder="officer@domain.org" />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>Mobile Number *</Label>
                    <Input {...register('mobileNumber')} placeholder="+91 9876543210" />
                    {errors.mobileNumber && <p className="text-xs text-destructive">{errors.mobileNumber.message}</p>}
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Temporary Password *</Label>
                    <Input type="password" {...register('password')} placeholder="Min 8 chars, letters & numbers" />
                    {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>Designation *</Label>
                    <SelectNative {...register('designationId')}>
                      <option value="">Select Designation</option>
                      {designations.map((d) => (
                        <option key={d.id} value={d.id}>
                          L{d.level} — {d.name} ({d.scope})
                        </option>
                      ))}
                    </SelectNative>
                    {errors.designationId && <p className="text-xs text-destructive">{errors.designationId.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>Department *</Label>
                    <SelectNative {...register('departmentId')}>
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </SelectNative>
                    {errors.departmentId && <p className="text-xs text-destructive">{errors.departmentId.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>District *</Label>
                    <SelectNative {...register('districtId')}>
                      <option value="">Select District</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </SelectNative>
                    {errors.districtId && <p className="text-xs text-destructive">{errors.districtId.message}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>Mandal (optional)</Label>
                    <SelectNative {...register('mandalId')} disabled={!districtId}>
                      <option value="">All / District-wide</option>
                      {mandals.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </SelectNative>
                  </div>
                  <div className="space-y-1">
                    <Label>Village (optional)</Label>
                    <SelectNative {...register('villageId')} disabled={!mandalId}>
                      <option value="">All / Mandal-wide</option>
                      {villages.map((v) => (
                        <option key={v.id} value={v.id}>{v.name}</option>
                      ))}
                    </SelectNative>
                  </div>
                  <div className="space-y-1">
                    <Label>Ward (optional)</Label>
                    <SelectNative {...register('wardId')} disabled={!villageId}>
                      <option value="">All / Village-wide</option>
                      {wards.map((w) => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </SelectNative>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating…' : 'Create Employee'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employees by name, ID, email, or designation…"
              className="pl-9"
            />
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading employees…</p>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No employees configured"
              description="Ensure designations, departments, and geography exist, then click Add Employee to provision your first official account."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Jurisdiction</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((emp) => (
                  <TableRow key={emp.uid}>
                    <TableCell className="font-mono text-xs">{emp.employeeId || '—'}</TableCell>
                    <TableCell>
                      <p className="font-medium text-navy-900">{emp.fullName}</p>
                      <p className="text-xs text-muted-foreground">{emp.email}</p>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{emp.designationName || '—'}</span>
                      <span className="ml-1.5 text-xs text-muted-foreground">(L{emp.hierarchyLevel || 1})</span>
                    </TableCell>
                    <TableCell>{emp.departmentName || '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {[emp.wardName, emp.villageName, emp.mandalName, emp.districtName]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={emp.accountStatus === 'active' ? 'success' : 'destructive'}>
                        {emp.accountStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => toggleStatus(emp)}>
                        {emp.accountStatus === 'active' ? (
                          <>
                            <UserX className="h-3.5 w-3.5" /> Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" /> Activate
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </AdminShell>
  );
}
