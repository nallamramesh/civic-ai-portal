import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, UserPlus, Info } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative, Textarea } from '@/components/ui/form-controls';
import { citizenRegisterSchema } from '@/lib/validators';
import { registerCitizen } from '@/services/authService';
import { listDistricts, listMandals, listVillages, listWards } from '@/services/geoService';
import { isFirebaseConfigured } from '@/lib/firebase';
import { extractErrorMessage } from '@/lib/utils';
import type { District, Mandal, Village, Ward } from '@/types';
import type { z } from 'zod';

type RegisterValues = z.infer<typeof citizenRegisterSchema>;

export function CitizenRegisterPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [mandals, setMandals] = useState<Mandal[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [geoLoading, setGeoLoading] = useState(isFirebaseConfigured);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(citizenRegisterSchema),
    defaultValues: { districtId: '', mandalId: '', villageId: '', wardId: '' },
  });

  const districtId = watch('districtId');
  const mandalId = watch('mandalId');
  const villageId = watch('villageId');

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    listDistricts()
      .then((d) => setDistricts(d.filter((x) => x.active)))
      .finally(() => setGeoLoading(false));
  }, []);

  useEffect(() => {
    setValue('mandalId', '');
    setValue('villageId', '');
    setValue('wardId', '');
    setMandals([]);
    setVillages([]);
    setWards([]);
    if (!districtId || !isFirebaseConfigured) return;
    listMandals(districtId).then((m) => setMandals(m.filter((x) => x.active)));
  }, [districtId, setValue]);

  useEffect(() => {
    setValue('villageId', '');
    setValue('wardId', '');
    setVillages([]);
    setWards([]);
    if (!mandalId || !isFirebaseConfigured) return;
    listVillages(mandalId).then((v) => setVillages(v.filter((x) => x.active)));
  }, [mandalId, setValue]);

  useEffect(() => {
    setValue('wardId', '');
    setWards([]);
    if (!villageId || !isFirebaseConfigured) return;
    listWards(villageId).then((w) => setWards(w.filter((x) => x.active)));
  }, [villageId, setValue]);

  const onSubmit = async (values: RegisterValues) => {
    setError(null);
    if (!isFirebaseConfigured) {
      setError('Firebase is not configured. Add credentials to .env before registering.');
      return;
    }
    try {
      const d = districts.find((x) => x.id === values.districtId);
      const m = mandals.find((x) => x.id === values.mandalId);
      const v = villages.find((x) => x.id === values.villageId);
      const w = wards.find((x) => x.id === values.wardId);

      await registerCitizen({
        fullName: values.fullName,
        mobileNumber: values.mobileNumber,
        email: values.email,
        password: values.password,
        districtId: values.districtId,
        districtName: d?.name || '',
        mandalId: values.mandalId,
        mandalName: m?.name || '',
        villageId: values.villageId,
        villageName: v?.name || '',
        wardId: values.wardId,
        wardName: w?.name || '',
        address: values.address,
      });

      toast.success('Registration successful! Welcome to Civic AI.');
      navigate('/citizen');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <div className="container py-10 sm:py-14 max-w-3xl">
        <Card className="shadow-elevated">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-2xl">Citizen Registration</CardTitle>
            <CardDescription>
              Register your account to file grievances and receive automated escalation updates.
              Location options are loaded live from the database.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {isFirebaseConfigured && !geoLoading && districts.length === 0 && (
              <div className="mb-5 flex items-start gap-2.5 rounded-md border border-saffron-200 bg-saffron-50 p-3.5 text-xs text-navy-900">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-saffron-700" />
                <p>
                  No Districts, Mandals, Villages, or Wards have been added to Firestore yet. An
                  Administrator must configure the geographical hierarchy in the Admin Dashboard
                  before citizen registration can complete.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name">Full Name *</Label>
                  <Input id="reg-name" placeholder="Enter your full name" {...register('fullName')} />
                  {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-mobile">Mobile Number *</Label>
                  <Input id="reg-mobile" type="tel" placeholder="+91 98765 43210" {...register('mobileNumber')} />
                  {errors.mobileNumber && <p className="text-xs text-destructive">{errors.mobileNumber.message}</p>}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="reg-email">Email Address *</Label>
                  <Input id="reg-email" type="email" placeholder="you@example.com" {...register('email')} />
                  {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">Password *</Label>
                  <Input id="reg-password" type="password" placeholder="Min 8 chars, letters & numbers" {...register('password')} />
                  {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-confirm">Confirm Password *</Label>
                  <Input id="reg-confirm" type="password" placeholder="Re-enter password" {...register('confirmPassword')} />
                  {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="text-sm font-semibold text-navy-900 mb-3">
                  Residential Jurisdiction
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-district">District *</Label>
                    <SelectNative id="reg-district" {...register('districtId')}>
                      <option value="">Select District</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </SelectNative>
                    {errors.districtId && <p className="text-xs text-destructive">{errors.districtId.message}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-mandal">Mandal *</Label>
                    <SelectNative id="reg-mandal" disabled={!districtId} {...register('mandalId')}>
                      <option value="">Select Mandal</option>
                      {mandals.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </SelectNative>
                    {errors.mandalId && <p className="text-xs text-destructive">{errors.mandalId.message}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-village">Village *</Label>
                    <SelectNative id="reg-village" disabled={!mandalId} {...register('villageId')}>
                      <option value="">Select Village</option>
                      {villages.map((v) => (
                        <option key={v.id} value={v.id}>{v.name}</option>
                      ))}
                    </SelectNative>
                    {errors.villageId && <p className="text-xs text-destructive">{errors.villageId.message}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reg-ward">Ward *</Label>
                    <SelectNative id="reg-ward" disabled={!villageId} {...register('wardId')}>
                      <option value="">Select Ward</option>
                      {wards.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} {w.number ? `(Ward ${w.number})` : ''}
                        </option>
                      ))}
                    </SelectNative>
                    {errors.wardId && <p className="text-xs text-destructive">{errors.wardId.message}</p>}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-address">Complete Address *</Label>
                <Textarea
                  id="reg-address"
                  rows={3}
                  placeholder="House number, street, locality, PIN code"
                  {...register('address')}
                />
                {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                <UserPlus className="h-4 w-4" />
                {isSubmitting ? 'Creating Account…' : 'Register Citizen Account'}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                Already registered?{' '}
                <Link to="/login" className="font-semibold text-navy-700 hover:underline">
                  Sign in here
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
