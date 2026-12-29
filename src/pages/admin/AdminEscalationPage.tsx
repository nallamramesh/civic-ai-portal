import { useEffect, useState } from 'react';
import { Play, Plus, Trash2, ArrowDown } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from './AdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, SelectNative } from '@/components/ui/form-controls';
import {
  listEscalationPolicies,
  saveEscalationPolicy,
  triggerManualEscalationCheck,
} from '@/services/adminService';
import { listCategories, listDesignations, listDistricts } from '@/services/geoService';
import { extractErrorMessage } from '@/lib/utils';
import type { ComplaintCategory, Designation, District, EscalationPolicy, EscalationStep } from '@/types';

export function AdminEscalationPage() {
  const [policies, setPolicies] = useState<EscalationPolicy[]>([]);
  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [running, setRunning] = useState(false);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [steps, setSteps] = useState<EscalationStep[]>([]);

  const loadAll = async () => {
    const [p, c, d, ds] = await Promise.all([
      listEscalationPolicies(),
      listCategories(),
      listDistricts(),
      listDesignations(),
    ]);
    setPolicies(p);
    setCategories(c);
    setDistricts(d);
    setDesignations(ds);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const addStep = () => {
    const first = designations[0];
    if (!first) {
      toast.error('Create at least one Designation before adding escalation steps.');
      return;
    }
    setSteps((prev) => [
      ...prev,
      {
        level: prev.length + 1,
        designationId: first.id,
        designationName: first.name,
        scope: first.scope,
        deadlineDays: prev.length === 0 ? 3 : prev.length === 1 ? 5 : 7,
      },
    ]);
  };

  const updateStep = (idx: number, patch: Partial<EscalationStep>) => {
    setSteps((prev) =>
      prev.map((s, i) => {
        if (i !== idx) return s;
        if (patch.designationId) {
          const d = designations.find((x) => x.id === patch.designationId);
          return {
            ...s,
            designationId: patch.designationId,
            designationName: d?.name || s.designationName,
            scope: d?.scope || s.scope,
          };
        }
        return { ...s, ...patch };
      })
    );
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || steps.length === 0) {
      toast.error('Provide a policy name and at least one escalation step.');
      return;
    }
    try {
      await saveEscalationPolicy({
        name: name.trim(),
        categoryId: categoryId || null,
        categoryName: categories.find((c) => c.id === categoryId)?.name || 'All Categories (Default)',
        districtId: districtId || null,
        districtName: districts.find((d) => d.id === districtId)?.name || 'All Districts',
        steps: steps.map((s, i) => ({ ...s, level: i + 1 })),
        active: true,
      });
      toast.success('Escalation policy saved.');
      setName('');
      setCategoryId('');
      setDistrictId('');
      setSteps([]);
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRunNow = async () => {
    setRunning(true);
    try {
      const res = await triggerManualEscalationCheck();
      toast.success(`Checked ${res.checked} overdue complaints · Escalated ${res.escalated} · Skipped ${res.skipped}`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="Escalation Policies & Deadlines"
        description="Configure custom escalation sequences and SLA deadlines per complaint category and district. Monitored hourly by Cloud Functions."
        actions={
          <Button variant="saffron" onClick={handleRunNow} disabled={running}>
            <Play className="h-4 w-4" />
            {running ? 'Running…' : 'Run Escalation Check Now'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Create Escalation Policy</CardTitle>
            <CardDescription>Leave category/district blank to set a global fallback policy.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSavePolicy} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Policy Name *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Standard Rural Grievance Escalation" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Category (optional)</Label>
                  <SelectNative value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    <option value="">All Categories (Default)</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </SelectNative>
                </div>
                <div className="space-y-1.5">
                  <Label>District (optional)</Label>
                  <SelectNative value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
                    <option value="">All Districts</option>
                    {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </SelectNative>
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <Label>Escalation Levels ({steps.length})</Label>
                  <Button type="button" size="sm" variant="outline" onClick={addStep}>
                    <Plus className="h-3.5 w-3.5" /> Add Level
                  </Button>
                </div>
                {steps.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Add ordered levels (e.g. Level 1 Ward Member: 3 days → Level 2 MPTC/GPTC: 5 days → Level 3 MRO/VRO: 7 days).
                  </p>
                )}
                {steps.map((s, idx) => (
                  <div key={idx} className="rounded-md border border-border bg-muted/30 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-navy-900">Level {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <SelectNative
                          value={s.designationId}
                          onChange={(e) => updateStep(idx, { designationId: e.target.value })}
                        >
                          {designations.map((d) => (
                            <option key={d.id} value={d.id}>{d.name} ({d.scope})</option>
                          ))}
                        </SelectNative>
                      </div>
                      <Input
                        type="number"
                        min={1}
                        max={90}
                        value={s.deadlineDays}
                        onChange={(e) => updateStep(idx, { deadlineDays: Math.max(1, Number(e.target.value)) })}
                        aria-label="Deadline in days"
                        placeholder="Days"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <Button type="submit" className="w-full">Save Escalation Policy</Button>
            </form>
          </CardContent>
        </Card>

        <div className="xl:col-span-7 space-y-4">
          {policies.length === 0 ? (
            <EmptyState
              title="No escalation policies defined"
              description="Create a default or category-specific escalation policy to enable automated deadline tracking and officer routing."
            />
          ) : (
            policies.map((p) => (
              <Card key={p.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
                  <div>
                    <CardTitle className="text-base">{p.name}</CardTitle>
                    <CardDescription>
                      {p.categoryName || 'All Categories'} · {p.districtName || 'All Districts'}
                    </CardDescription>
                  </div>
                  <Badge variant={p.active ? 'success' : 'outline'}>
                    {p.active ? 'Active' : 'Inactive'}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-2">
                  {p.steps.map((s, idx) => (
                    <div key={idx}>
                      <div className="flex items-center justify-between rounded-md border border-border bg-navy-50/40 px-3 py-2 text-sm">
                        <span className="font-medium text-navy-900">
                          Level {s.level}: {s.designationName}
                          <span className="ml-2 text-xs text-muted-foreground capitalize">({s.scope} scope)</span>
                        </span>
                        <Badge variant="saffron">{s.deadlineDays} day{s.deadlineDays === 1 ? '' : 's'}</Badge>
                      </div>
                      {idx < p.steps.length - 1 && (
                        <div className="flex justify-center py-0.5 text-muted-foreground">
                          <ArrowDown className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
