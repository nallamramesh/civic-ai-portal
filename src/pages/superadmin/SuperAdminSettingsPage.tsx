import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { SuperAdminShell } from './SuperAdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { Switch } from '@/components/ui/primitives';
import { useAuth } from '@/contexts/AuthContext';
import { fetchSystemSettings, saveSystemSettings } from '@/services/adminService';
import { extractErrorMessage } from '@/lib/utils';
import type { SystemSettings } from '@/types';

const DEFAULT_SETTINGS: SystemSettings = {
  id: 'global',
  portalName: 'Civic AI',
  organizationDisclaimer:
    'Independent public grievance management platform. Not an officially operated government portal unless formally authorized.',
  supportEmail: 'support@civic-ai.example',
  supportPhone: '',
  defaultStateName: '',
  maxUploadSizeMb: 5,
  maxAttachmentsPerComplaint: 5,
  autoEscalationEnabled: true,
  escalationCheckIntervalMinutes: 60,
  allowCitizenReopen: true,
  maxReopenCount: 3,
  duplicateDetectionWindowHours: 24,
  referencePrefix: 'GRV',
};

export function SuperAdminSettingsPage() {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSystemSettings().then((s) => {
      if (s) setSettings({ ...DEFAULT_SETTINGS, ...s });
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.uid) return;
    setSaving(true);
    try {
      await saveSystemSettings(settings, profile.uid);
      toast.success('System settings saved.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SuperAdminShell>
      <PageHeader
        title="Global System Settings"
        description="Configure portal identity, reference numbering prefix, upload limits, and escalation automation flags."
      />

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="text-base">Platform Configuration</CardTitle>
          <CardDescription>Changes apply immediately to Cloud Functions and new submissions.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Portal Name</Label>
                <Input value={settings.portalName} onChange={(e) => setSettings({ ...settings, portalName: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Reference ID Prefix</Label>
                <Input value={settings.referencePrefix} onChange={(e) => setSettings({ ...settings, referencePrefix: e.target.value.toUpperCase() })} maxLength={6} />
              </div>
              <div className="space-y-1.5">
                <Label>Support Email</Label>
                <Input value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Support Phone</Label>
                <Input value={settings.supportPhone} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Max Upload Size (MB)</Label>
                <Input type="number" min={1} max={20} value={settings.maxUploadSizeMb} onChange={(e) => setSettings({ ...settings, maxUploadSizeMb: Number(e.target.value) })} />
              </div>
              <div className="space-y-1.5">
                <Label>Duplicate Detection Window (Hours)</Label>
                <Input type="number" min={0} max={168} value={settings.duplicateDetectionWindowHours} onChange={(e) => setSettings({ ...settings, duplicateDetectionWindowHours: Number(e.target.value) })} />
              </div>
              <div className="space-y-1.5">
                <Label>Max Citizen Reopen Count</Label>
                <Input type="number" min={1} max={10} value={settings.maxReopenCount} onChange={(e) => setSettings({ ...settings, maxReopenCount: Number(e.target.value) })} />
              </div>
              <div className="space-y-1.5">
                <Label>Default State Name</Label>
                <Input value={settings.defaultStateName} onChange={(e) => setSettings({ ...settings, defaultStateName: e.target.value })} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Portal Independence Disclaimer</Label>
              <Textarea rows={3} value={settings.organizationDisclaimer} onChange={(e) => setSettings({ ...settings, organizationDisclaimer: e.target.value })} />
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-navy-900">Enable Automatic Scheduled Escalation</p>
                  <p className="text-xs text-muted-foreground">When enabled, Cloud Functions automatically escalate overdue unresolved complaints.</p>
                </div>
                <Switch
                  checked={settings.autoEscalationEnabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, autoEscalationEnabled: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-navy-900">Allow Citizen Reopen Requests</p>
                  <p className="text-xs text-muted-foreground">Permits citizens to reopen resolved/closed/rejected complaints up to the max limit.</p>
                </div>
                <Switch
                  checked={settings.allowCitizenReopen}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowCitizenReopen: checked })}
                />
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving…' : 'Save Settings'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </SuperAdminShell>
  );
}
