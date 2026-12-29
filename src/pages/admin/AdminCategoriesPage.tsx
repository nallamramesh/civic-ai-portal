import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from './AdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative } from '@/components/ui/form-controls';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/primitives';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  createCategory,
  createDepartment,
  createDesignation,
  deleteConfigDoc,
  listCategories,
  listDepartments,
  listDesignations,
} from '@/services/geoService';
import { extractErrorMessage } from '@/lib/utils';
import type { ComplaintCategory, Department, Designation } from '@/types';

export function AdminCategoriesPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [categories, setCategories] = useState<ComplaintCategory[]>([]);

  const [deptForm, setDeptForm] = useState({ name: '', code: '', description: '' });
  const [desigForm, setDesigForm] = useState({
    name: '',
    code: '',
    level: 1,
    scope: 'ward' as Designation['scope'],
    departmentId: '',
  });
  const [catForm, setCatForm] = useState({
    name: '',
    code: '',
    description: '',
    departmentId: '',
    iconKey: 'ClipboardList',
  });

  const loadAll = async () => {
    const [d, ds, c] = await Promise.all([listDepartments(), listDesignations(), listCategories()]);
    setDepartments(d);
    setDesignations(ds);
    setCategories(c);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const addDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.name.trim()) return;
    try {
      await createDepartment({ ...deptForm, active: true });
      setDeptForm({ name: '', code: '', description: '' });
      toast.success('Department created.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const addDesig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desigForm.name.trim()) return;
    try {
      await createDesignation({ ...desigForm, level: Number(desigForm.level), active: true });
      setDesigForm({ name: '', code: '', level: 1, scope: 'ward', departmentId: '' });
      toast.success('Designation created.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const addCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    try {
      const dept = departments.find((d) => d.id === catForm.departmentId);
      await createCategory({ ...catForm, departmentName: dept?.name || '', active: true });
      setCatForm({ name: '', code: '', description: '', departmentId: '', iconKey: 'ClipboardList' });
      toast.success('Category created.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const removeItem = async (col: string, id: string) => {
    try {
      await deleteConfigDoc(col, id);
      toast.success('Removed.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="Departments, Designations & Categories"
        description="Configure officer hierarchy levels, departments, and public grievance categories dynamically."
      />

      <Tabs defaultValue="categories">
        <TabsList>
          <TabsTrigger value="categories">Categories ({categories.length})</TabsTrigger>
          <TabsTrigger value="departments">Departments ({departments.length})</TabsTrigger>
          <TabsTrigger value="designations">Designations ({designations.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add Complaint Category</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addCat} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                <div className="space-y-1">
                  <Label>Category Name *</Label>
                  <Input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="Drinking Water" />
                </div>
                <div className="space-y-1">
                  <Label>Department</Label>
                  <SelectNative value={catForm.departmentId} onChange={(e) => setCatForm({ ...catForm, departmentId: e.target.value })}>
                    <option value="">None / General</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </SelectNative>
                </div>
                <div className="space-y-1">
                  <Label>Description</Label>
                  <Input value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} placeholder="Short description" />
                </div>
                <Button type="submit"><Plus className="h-4 w-4" /> Add Category</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-0">
              {categories.length === 0 ? (
                <div className="p-6"><EmptyState title="No categories configured" description="Add complaint categories so citizens can classify their grievances." /></div>
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Category</TableHead><TableHead>Department</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {categories.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>{c.departmentName || '—'}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs truncate">{c.description}</TableCell>
                        <TableCell className="text-right">
                          <Button size="icon" variant="ghost" onClick={() => removeItem('complaintCategories', c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="departments" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add Department</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addDept} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div className="space-y-1"><Label>Name *</Label><Input value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} placeholder="Water Supply Dept" /></div>
                <div className="space-y-1"><Label>Code</Label><Input value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} placeholder="RWS" /></div>
                <div className="space-y-1"><Label>Description</Label><Input value={deptForm.description} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} placeholder="Scope summary" /></div>
                <Button type="submit"><Plus className="h-4 w-4" /> Add Department</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-0">
              {departments.length === 0 ? (
                <div className="p-6"><EmptyState title="No departments added" description="Create departments to organize officers and complaint categories." /></div>
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Code</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {departments.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">{d.name}</TableCell>
                        <TableCell className="font-mono text-xs">{d.code || '—'}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{d.description || '—'}</TableCell>
                        <TableCell className="text-right">
                          <Button size="icon" variant="ghost" onClick={() => removeItem('departments', d.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="designations" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add Officer Designation (Hierarchy Level 1–5)</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addDesig} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div className="space-y-1"><Label>Designation Name *</Label><Input value={desigForm.name} onChange={(e) => setDesigForm({ ...desigForm, name: e.target.value })} placeholder="Ward Member" /></div>
                <div className="space-y-1"><Label>Code</Label><Input value={desigForm.code} onChange={(e) => setDesigForm({ ...desigForm, code: e.target.value })} placeholder="WARD_MEM" /></div>
                <div className="space-y-1">
                  <Label>Hierarchy Level</Label>
                  <SelectNative value={String(desigForm.level)} onChange={(e) => setDesigForm({ ...desigForm, level: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5].map((l) => <option key={l} value={l}>Level {l}</option>)}
                  </SelectNative>
                </div>
                <div className="space-y-1">
                  <Label>Jurisdiction Scope</Label>
                  <SelectNative value={desigForm.scope} onChange={(e) => setDesigForm({ ...desigForm, scope: e.target.value as Designation['scope'] })}>
                    <option value="ward">Ward</option>
                    <option value="village">Village</option>
                    <option value="mandal">Mandal</option>
                    <option value="district">District</option>
                    <option value="state">State</option>
                  </SelectNative>
                </div>
                <Button type="submit"><Plus className="h-4 w-4" /> Add</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-0">
              {designations.length === 0 ? (
                <div className="p-6"><EmptyState title="No designations added" description="Create designations like Ward Member (L1), MPTC/GPTC (L2), MRO/VRO (L3), and District Authorities (L4–L5)." /></div>
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Level</TableHead><TableHead>Designation</TableHead><TableHead>Code</TableHead><TableHead>Scope</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {designations.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-semibold">Level {d.level}</TableCell>
                        <TableCell className="font-medium">{d.name}</TableCell>
                        <TableCell className="font-mono text-xs">{d.code || '—'}</TableCell>
                        <TableCell className="capitalize">{d.scope}</TableCell>
                        <TableCell className="text-right">
                          <Button size="icon" variant="ghost" onClick={() => removeItem('designations', d.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminShell>
  );
}
