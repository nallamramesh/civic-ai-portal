import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, FileText, Image as ImageIcon, Info, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { CitizenShell } from './CitizenShell';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative, Textarea } from '@/components/ui/form-controls';
import { useAuth } from '@/contexts/AuthContext';
import { complaintSubmissionSchema } from '@/lib/validators';
import { listCategories, listDistricts, listMandals, listVillages, listWards } from '@/services/geoService';
import { submitComplaintViaFunction, uploadAttachments } from '@/services/complaintService';
import { extractErrorMessage, formatDateTime, formatFileSize, validateUploadFile } from '@/lib/utils';
import type { ComplaintCategory, District, Mandal, Village, Ward } from '@/types';
import type { z } from 'zod';

type SubmitValues = z.infer<typeof complaintSubmissionSchema>;

export function SubmitComplaintPage() {
  const { profile } = useAuth();
  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [mandals, setMandals] = useState<Mandal[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [documents, setDocuments] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    id: string;
    complaintId: string;
    status: string;
    currentAuthority: string;
    assignedOfficerName: string | null;
    escalationDeadline: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SubmitValues>({
    resolver: zodResolver(complaintSubmissionSchema),
    defaultValues: {
      districtId: profile?.districtId || '',
      mandalId: profile?.mandalId || '',
      villageId: profile?.villageId || '',
      wardId: profile?.wardId || '',
      address: profile?.address || '',
      landmark: '',
    },
  });

  const districtId = watch('districtId');
  const mandalId = watch('mandalId');
  const villageId = watch('villageId');

  useEffect(() => {
    Promise.all([listCategories(), listDistricts()]).then(([cats, dists]) => {
      setCategories(cats.filter((c) => c.active));
      setDistricts(dists.filter((d) => d.active));
    });
  }, []);

  useEffect(() => {
    if (!districtId) {
      setMandals([]);
      return;
    }
    listMandals(districtId).then((m) => setMandals(m.filter((x) => x.active)));
  }, [districtId]);

  useEffect(() => {
    if (!mandalId) {
      setVillages([]);
      return;
    }
    listVillages(mandalId).then((v) => setVillages(v.filter((x) => x.active)));
  }, [mandalId]);

  useEffect(() => {
    if (!villageId) {
      setWards([]);
      return;
    }
    listWards(villageId).then((w) => setWards(w.filter((x) => x.active)));
  }, [villageId]);

  const handleFilePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'photo' | 'document'
  ) => {
    const picked = Array.from(e.target.files || []);
    for (const f of picked) {
      const err = validateUploadFile(f, kind);
      if (err) {
        toast.error(err);
        e.target.value = '';
        return;
      }
    }
    if (kind === 'photo') {
      setPhotos((prev) => [...prev, ...picked].slice(0, 3));
    } else {
      setDocuments((prev) => [...prev, ...picked].slice(0, 3));
    }
    e.target.value = '';
  };

  const onSubmit = async (values: SubmitValues) => {
    if (!profile?.uid) return;
    setUploading(true);
    try {
      const [uploadedPhotos, uploadedDocs] = await Promise.all([
        photos.length > 0
          ? uploadAttachments(photos, 'staging', profile.uid, 'photo', profile.uid)
          : Promise.resolve([]),
        documents.length > 0
          ? uploadAttachments(documents, 'staging', profile.uid, 'document', profile.uid)
          : Promise.resolve([]),
      ]);

      const result = await submitComplaintViaFunction({
        ...values,
        attachments: [...uploadedPhotos, ...uploadedDocs],
      });

      setConfirmation(result);
      setPhotos([]);
      setDocuments([]);
      reset();
      toast.success(`Complaint submitted! Reference: ${result.complaintId}`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  if (confirmation) {
    return (
      <CitizenShell>
        <div className="max-w-2xl mx-auto py-8">
          <Card className="border-emerald-200 shadow-elevated">
            <CardContent className="p-8 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-navy-900">Complaint Registered Successfully</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Save your unique reference number to track progress and automated escalation.
                </p>
              </div>
              <div className="rounded-lg border border-navy-200 bg-navy-50 px-6 py-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">
                  Reference Number
                </p>
                <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-navy-900 tracking-wide">
                  {confirmation.complaintId}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left text-sm rounded-lg border border-border p-4 bg-white">
                <div>
                  <span className="text-xs text-muted-foreground">Status</span>
                  <p className="font-semibold text-navy-900">{confirmation.status}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Assigned Authority</span>
                  <p className="font-semibold text-navy-900">{confirmation.currentAuthority}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Responsible Officer</span>
                  <p className="font-medium text-navy-900">
                    {confirmation.assignedOfficerName || 'Pending administrative assignment'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Resolution SLA Deadline</span>
                  <p className="font-medium text-navy-900">
                    {formatDateTime(confirmation.escalationDeadline)}
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <Button asChild>
                  <Link to={`/citizen/complaints/${confirmation.id}`}>View Complaint Details</Link>
                </Button>
                <Button variant="outline" onClick={() => setConfirmation(null)}>
                  Submit Another Complaint
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </CitizenShell>
    );
  }

  return (
    <CitizenShell>
      <PageHeader
        title="Submit a Public Grievance"
        description="Provide accurate location and problem details. Your complaint is automatically routed via server-side Cloud Functions."
      />

      {categories.length === 0 && (
        <div className="mb-5 flex items-start gap-2.5 rounded-md border border-saffron-200 bg-saffron-50 p-4 text-xs sm:text-sm text-navy-900">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-saffron-700" />
          <p>
            Complaint categories or geographic locations have not been configured in Firestore yet.
            An Administrator should add Districts, Mandals, Villages, Wards, and Categories in the
            Admin Dashboard before submitting grievances.
          </p>
        </div>
      )}

      <Card className="max-w-4xl">
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cmp-title">Complaint Title *</Label>
                <Input
                  id="cmp-title"
                  placeholder="Concise summary of the issue (e.g., Broken drinking water pipe near main junction)"
                  {...register('title')}
                />
                {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cmp-category">Complaint Category *</Label>
                <SelectNative id="cmp-category" {...register('category')}>
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} {cat.departmentName ? `(${cat.departmentName})` : ''}
                    </option>
                  ))}
                </SelectNative>
                {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cmp-desc">Detailed Description *</Label>
                <Textarea
                  id="cmp-desc"
                  rows={5}
                  placeholder="Describe what happened, how long the issue has persisted, and how it affects residents…"
                  {...register('description')}
                />
                {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
              </div>
            </div>

            <div className="border-t border-border pt-5">
              <h3 className="text-sm font-semibold text-navy-900 mb-3">Location &amp; Jurisdiction</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cmp-district">District *</Label>
                  <SelectNative
                    id="cmp-district"
                    {...register('districtId', {
                      onChange: () => {
                        setValue('mandalId', '');
                        setValue('villageId', '');
                        setValue('wardId', '');
                      },
                    })}
                  >
                    <option value="">Select District</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </SelectNative>
                  {errors.districtId && <p className="text-xs text-destructive">{errors.districtId.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cmp-mandal">Mandal *</Label>
                  <SelectNative
                    id="cmp-mandal"
                    disabled={!districtId}
                    {...register('mandalId', {
                      onChange: () => {
                        setValue('villageId', '');
                        setValue('wardId', '');
                      },
                    })}
                  >
                    <option value="">Select Mandal</option>
                    {mandals.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </SelectNative>
                  {errors.mandalId && <p className="text-xs text-destructive">{errors.mandalId.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cmp-village">Village *</Label>
                  <SelectNative
                    id="cmp-village"
                    disabled={!mandalId}
                    {...register('villageId', { onChange: () => setValue('wardId', '') })}
                  >
                    <option value="">Select Village</option>
                    {villages.map((v) => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </SelectNative>
                  {errors.villageId && <p className="text-xs text-destructive">{errors.villageId.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cmp-ward">Ward *</Label>
                  <SelectNative id="cmp-ward" disabled={!villageId} {...register('wardId')}>
                    <option value="">Select Ward</option>
                    {wards.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} {w.number ? `(Ward ${w.number})` : ''}
                      </option>
                    ))}
                  </SelectNative>
                  {errors.wardId && <p className="text-xs text-destructive">{errors.wardId.message}</p>}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cmp-address">Full Problem Address *</Label>
                  <Textarea
                    id="cmp-address"
                    rows={2}
                    placeholder="Street, colony, house numbers affected, PIN code"
                    {...register('address')}
                  />
                  {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cmp-landmark">Nearby Landmark (Optional)</Label>
                  <Input
                    id="cmp-landmark"
                    placeholder="e.g., Opposite Primary School or Bus Stop"
                    {...register('landmark')}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="cmp-photos">Supporting Photographs (JPG, PNG, WebP · max 3 · 5 MB each)</Label>
                <label
                  htmlFor="cmp-photos"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-navy-200 bg-navy-50/40 px-4 py-5 text-center hover:bg-navy-50 transition-colors"
                >
                  <ImageIcon className="h-5 w-5 text-navy-600 mb-1" />
                  <span className="text-xs font-medium text-navy-800">Click to select photographs</span>
                  <input
                    id="cmp-photos"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFilePick(e, 'photo')}
                  />
                </label>
                {photos.map((f, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 rounded border border-border bg-white px-3 py-1.5 text-xs">
                    <span className="truncate">{f.name} ({formatFileSize(f.size)})</span>
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-destructive hover:opacity-80"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label htmlFor="cmp-docs">Supporting Documents (PDF or image · max 3 · 5 MB each)</Label>
                <label
                  htmlFor="cmp-docs"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-navy-200 bg-navy-50/40 px-4 py-5 text-center hover:bg-navy-50 transition-colors"
                >
                  <FileText className="h-5 w-5 text-navy-600 mb-1" />
                  <span className="text-xs font-medium text-navy-800">Click to attach documents</span>
                  <input
                    id="cmp-docs"
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFilePick(e, 'document')}
                  />
                </label>
                {documents.map((f, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 rounded border border-border bg-white px-3 py-1.5 text-xs">
                    <span className="truncate">{f.name} ({formatFileSize(f.size)})</span>
                    <button
                      type="button"
                      onClick={() => setDocuments((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-destructive hover:opacity-80"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2 border-t border-border">
              <Button asChild type="button" variant="outline">
                <Link to="/citizen">Cancel</Link>
              </Button>
              <Button type="submit" size="lg" disabled={isSubmitting || uploading}>
                <Upload className="h-4 w-4" />
                {isSubmitting || uploading ? 'Submitting Grievance…' : 'Submit Complaint'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </CitizenShell>
  );
}
