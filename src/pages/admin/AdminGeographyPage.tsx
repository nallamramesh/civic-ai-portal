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
  createDistrict,
  createMandal,
  createVillage,
  createWard,
  deleteConfigDoc,
  listDistricts,
  listMandals,
  listVillages,
  listWards,
} from '@/services/geoService';
import { extractErrorMessage } from '@/lib/utils';
import type { District, Mandal, Village, Ward } from '@/types';

export function AdminGeographyPage() {
  const [districts, setDistricts] = useState<District[]>([]);
  const [mandals, setMandals] = useState<Mandal[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);

  const [distForm, setDistForm] = useState({ name: '', code: '', stateName: '' });
  const [mandalForm, setMandalForm] = useState({ districtId: '', name: '', code: '' });
  const [villageForm, setVillageForm] = useState({ districtId: '', mandalId: '', name: '', code: '' });
  const [wardForm, setWardForm] = useState({ districtId: '', mandalId: '', villageId: '', name: '', number: '' });

  const loadAll = async () => {
    const [d, m, v, w] = await Promise.all([
      listDistricts(),
      listMandals(),
      listVillages(),
      listWards(),
    ]);
    setDistricts(d);
    setMandals(m);
    setVillages(v);
    setWards(w);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const addDistrict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!distForm.name.trim()) return;
    try {
      await createDistrict({ ...distForm, active: true });
      setDistForm({ name: '', code: '', stateName: '' });
      toast.success('District added.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const addMandal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mandalForm.districtId || !mandalForm.name.trim()) return;
    try {
      const dist = districts.find((d) => d.id === mandalForm.districtId);
      await createMandal({ ...mandalForm, districtName: dist?.name || '', active: true });
      setMandalForm({ districtId: mandalForm.districtId, name: '', code: '' });
      toast.success('Mandal added.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const addVillage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!villageForm.mandalId || !villageForm.name.trim()) return;
    try {
      const m = mandals.find((x) => x.id === villageForm.mandalId);
      await createVillage({
        districtId: m?.districtId || villageForm.districtId,
        mandalId: villageForm.mandalId,
        mandalName: m?.name || '',
        name: villageForm.name,
        code: villageForm.code,
        active: true,
      });
      setVillageForm({ ...villageForm, name: '', code: '' });
      toast.success('Village added.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const addWard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wardForm.villageId || !wardForm.name.trim()) return;
    try {
      const v = villages.find((x) => x.id === wardForm.villageId);
      await createWard({
        districtId: v?.districtId || '',
        mandalId: v?.mandalId || '',
        villageId: wardForm.villageId,
        villageName: v?.name || '',
        name: wardForm.name,
        number: wardForm.number,
        active: true,
      });
      setWardForm({ ...wardForm, name: '', number: '' });
      toast.success('Ward added.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (col: string, id: string) => {
    try {
      await deleteConfigDoc(col, id);
      toast.success('Entry deleted.');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="Geographical Hierarchy"
        description="Configure State → District → Mandal → Village → Ward dynamically in Firestore. Nothing is hardcoded."
      />

      <Tabs defaultValue="districts">
        <TabsList>
          <TabsTrigger value="districts">Districts ({districts.length})</TabsTrigger>
          <TabsTrigger value="mandals">Mandals ({mandals.length})</TabsTrigger>
          <TabsTrigger value="villages">Villages ({villages.length})</TabsTrigger>
          <TabsTrigger value="wards">Wards ({wards.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="districts" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add District</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addDistrict} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div className="space-y-1">
                  <Label>District Name *</Label>
                  <Input value={distForm.name} onChange={(e) => setDistForm({ ...distForm, name: e.target.value })} placeholder="District name" />
                </div>
                <div className="space-y-1">
                  <Label>Code</Label>
                  <Input value={distForm.code} onChange={(e) => setDistForm({ ...distForm, code: e.target.value })} placeholder="DST-01" />
                </div>
                <div className="space-y-1">
                  <Label>State</Label>
                  <Input value={distForm.stateName} onChange={(e) => setDistForm({ ...distForm, stateName: e.target.value })} placeholder="State name" />
                </div>
                <Button type="submit"><Plus className="h-4 w-4" /> Add District</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              {districts.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="No districts added" description="Create your first district above to unlock mandals, villages, wards, and citizen registration." />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow><TableHead>Name</TableHead><TableHead>Code</TableHead><TableHead>State</TableHead><TableHead className="text-right">Action</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {districts.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">{d.name}</TableCell>
                        <TableCell className="font-mono text-xs">{d.code || '—'}</TableCell>
                        <TableCell>{d.stateName || '—'}</TableCell>
                        <TableCell className="text-right">
                          <Button size="icon" variant="ghost" onClick={() => handleDelete('districts', d.id)} aria-label="Delete district">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mandals" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add Mandal</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addMandal} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div className="space-y-1">
                  <Label>District *</Label>
                  <SelectNative value={mandalForm.districtId} onChange={(e) => setMandalForm({ ...mandalForm, districtId: e.target.value })}>
                    <option value="">Select District</option>
                    {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </SelectNative>
                </div>
                <div className="space-y-1">
                  <Label>Mandal Name *</Label>
                  <Input value={mandalForm.name} onChange={(e) => setMandalForm({ ...mandalForm, name: e.target.value })} placeholder="Mandal name" />
                </div>
                <div className="space-y-1">
                  <Label>Code</Label>
                  <Input value={mandalForm.code} onChange={(e) => setMandalForm({ ...mandalForm, code: e.target.value })} placeholder="MND-01" />
                </div>
                <Button type="submit"><Plus className="h-4 w-4" /> Add Mandal</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-0">
              {mandals.length === 0 ? (
                <div className="p-6"><EmptyState title="No mandals added" description="Select a district and add its mandals." /></div>
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Mandal</TableHead><TableHead>District</TableHead><TableHead>Code</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {mandals.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.name}</TableCell>
                        <TableCell>{m.districtName || '—'}</TableCell>
                        <TableCell className="font-mono text-xs">{m.code || '—'}</TableCell>
                        <TableCell className="text-right">
                          <Button size="icon" variant="ghost" onClick={() => handleDelete('mandals', m.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="villages" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add Village</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addVillage} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div className="space-y-1">
                  <Label>Mandal *</Label>
                  <SelectNative value={villageForm.mandalId} onChange={(e) => setVillageForm({ ...villageForm, mandalId: e.target.value })}>
                    <option value="">Select Mandal</option>
                    {mandals.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.districtName})</option>)}
                  </SelectNative>
                </div>
                <div className="space-y-1">
                  <Label>Village Name *</Label>
                  <Input value={villageForm.name} onChange={(e) => setVillageForm({ ...villageForm, name: e.target.value })} placeholder="Village name" />
                </div>
                <div className="space-y-1">
                  <Label>Code</Label>
                  <Input value={villageForm.code} onChange={(e) => setVillageForm({ ...villageForm, code: e.target.value })} placeholder="VLG-01" />
                </div>
                <Button type="submit"><Plus className="h-4 w-4" /> Add Village</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-0">
              {villages.length === 0 ? (
                <div className="p-6"><EmptyState title="No villages added" description="Select a mandal and add villages." /></div>
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Village</TableHead><TableHead>Mandal</TableHead><TableHead>Code</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {villages.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-medium">{v.name}</TableCell>
                        <TableCell>{v.mandalName || '—'}</TableCell>
                        <TableCell className="font-mono text-xs">{v.code || '—'}</TableCell>
                        <TableCell className="text-right">
                          <Button size="icon" variant="ghost" onClick={() => handleDelete('villages', v.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="wards" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Add Ward</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addWard} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div className="space-y-1">
                  <Label>Village *</Label>
                  <SelectNative value={wardForm.villageId} onChange={(e) => setWardForm({ ...wardForm, villageId: e.target.value })}>
                    <option value="">Select Village</option>
                    {villages.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.mandalName})</option>)}
                  </SelectNative>
                </div>
                <div className="space-y-1">
                  <Label>Ward Name *</Label>
                  <Input value={wardForm.name} onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })} placeholder="Ward 1 - East" />
                </div>
                <div className="space-y-1">
                  <Label>Ward Number</Label>
                  <Input value={wardForm.number} onChange={(e) => setWardForm({ ...wardForm, number: e.target.value })} placeholder="01" />
                </div>
                <Button type="submit"><Plus className="h-4 w-4" /> Add Ward</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-0">
              {wards.length === 0 ? (
                <div className="p-6"><EmptyState title="No wards added" description="Select a village and create wards." /></div>
              ) : (
                <Table>
                  <TableHeader><TableRow><TableHead>Ward</TableHead><TableHead>Number</TableHead><TableHead>Village</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {wards.map((w) => (
                      <TableRow key={w.id}>
                        <TableCell className="font-medium">{w.name}</TableCell>
                        <TableCell className="font-mono text-xs">{w.number || '—'}</TableCell>
                        <TableCell>{w.villageName || '—'}</TableCell>
                        <TableCell className="text-right">
                          <Button size="icon" variant="ghost" onClick={() => handleDelete('wards', w.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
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
