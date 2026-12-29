import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative, Textarea } from '@/components/ui/form-controls';
import { useAuth } from '@/contexts/AuthContext';
import { profileUpdateSchema } from '@/lib/validators';
import { updateOwnProfile } from '@/services/authService';
import { listDistricts, listMandals, listVillages, listWards } from '@/services/geoService';
import { extractErrorMessage, getRoleLabel } from '@/lib/utils';
import type { District, Mandal, Village, Ward } from '@/types';
import type { z } from 'zod';

type ProfileValues = z.infer<typeof profileUpdateSchema>;

export function SharedProfileView({ shell: Shell }: { shell: ({ children }: { children: React.ReactNode }) => JSX.Element }) {
  const { profile, refreshProfile } = useAuth();
  const [districts, setDistricts] = useState<District[]>([]);
  const [mandals, setMandals] = useState<Mandal[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileUpdateSchema),
  });

  const districtId = watch('districtId');
  const mandalId = watch('mandalId');
  const villageId = watch('villageId');

  useEffect(() => {
    listDistricts().then(setDistricts).catch(() => {});
  }, []);

  useEffect(() => {
    if (profile) {
      reset({
        fullName: profile.fullName || '',
        mobileNumber: profile.mobileNumber || '',
        districtId: profile.districtId || '',
        mandalId: profile.mandalId || '',
        villageId: profile.villageId || '',
        wardId: profile.wardId || '',
        address: profile.address || '',
      });
    }
  }, [profile, reset]);

  useEffect(() => {
    if (!districtId) return;
    listMandals(districtId).then(setMandals).catch(() => {});
  }, [districtId]);

  useEffect(() => {
    if (!mandalId) return;
    listVillages(mandalId).then(setVillages).catch(() => {});
  }, [mandalId]);

  useEffect(() => {
    if (!villageId) return;
    listWards(villageId).then(setWards).catch(() => {});
  }, [villageId]);

  const onSubmit = async (values: ProfileValues) => {
    if (!profile?.uid) return;
    try {
      await updateOwnProfile(profile.uid, {
        ...values,
        districtName: districts.find((d) => d.id === values.districtId)?.name || profile.districtName,
        mandalName: mandals.find((m) => m.id === values.mandalId)?.name || profile.mandalName,
        villageName: villages.find((v) => v.id === values.villageId)?.name || profile.villageName,
        wardName: wards.find((w) => w.id === values.wardId)?.name || profile.wardName,
      });
      await refreshProfile();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <Shell>
      <PageHeader title="My Profile" description="Manage your personal contact information and residential details." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="font-medium break-all">{profile?.email}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Role</p>
              <p className="font-semibold text-navy-900">{getRoleLabel(profile?.role)}</p>
            </div>
            {profile?.employeeId && (
              <div>
                <p className="text-xs text-muted-foreground">Employee ID</p>
                <p className="font-mono font-medium">{profile.employeeId}</p>
              </div>
            )}
            {profile?.designationName && (
              <div>
                <p className="text-xs text-muted-foreground">Designation</p>
                <p className="font-medium">{profile.designationName}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Account Status</p>
              <p className="capitalize font-medium text-emerald-700">{profile?.accountStatus}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Edit Profile</CardTitle>
            <CardDescription>
              Role permissions and administrative designations cannot be modified by users.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-name">Full Name</Label>
                  <Input id="prof-name" {...register('fullName')} />
                  {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-mobile">Mobile Number</Label>
                  <Input id="prof-mobile" {...register('mobileNumber')} />
                  {errors.mobileNumber && <p className="text-xs text-destructive">{errors.mobileNumber.message}</p>}
                </div>

                {profile?.role === 'citizen' && (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-district">District</Label>
                      <SelectNative id="prof-district" {...register('districtId')}>
                        <option value="">Select District</option>
                        {districts.map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </SelectNative>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-mandal">Mandal</Label>
                      <SelectNative id="prof-mandal" {...register('mandalId')}>
                        <option value="">Select Mandal</option>
                        {mandals.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </SelectNative>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-village">Village</Label>
                      <SelectNative id="prof-village" {...register('villageId')}>
                        <option value="">Select Village</option>
                        {villages.map((v) => (
                          <option key={v.id} value={v.id}>{v.name}</option>
                        ))}
                      </SelectNative>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-ward">Ward</Label>
                      <SelectNative id="prof-ward" {...register('wardId')}>
                        <option value="">Select Ward</option>
                        {wards.map((w) => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </SelectNative>
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="prof-address">Address</Label>
                      <Textarea id="prof-address" rows={3} {...register('address')} />
                    </div>
                  </>
                )}
              </div>

              <Button type="submit" disabled={isSubmitting}>
                <Save className="h-4 w-4" />
                {isSubmitting ? 'Saving…' : 'Save Changes'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}
