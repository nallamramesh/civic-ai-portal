import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { PUBLIC_SERVICE_CATEGORIES } from '@/lib/constants';
import { listCategories } from '@/services/geoService';
import type { ComplaintCategory } from '@/types';

export function ServicesPage() {
  const [dbCategories, setDbCategories] = useState<ComplaintCategory[]>([]);

  useEffect(() => {
    listCategories()
      .then((items) => setDbCategories(items.filter((c) => c.active)))
      .catch(() => setDbCategories([]));
  }, []);

  return (
    <PublicLayout>
      <section className="bg-navy-900 text-white py-12 sm:py-16">
        <div className="container">
          <h1 className="font-display text-3xl sm:text-4xl font-bold">Public Service Categories</h1>
          <p className="mt-3 max-w-2xl text-navy-100 text-sm sm:text-base">
            Explore the types of grievances supported by Civic AI. Administrators can customize
            active categories, departments, and escalation pathways dynamically from Firestore.
          </p>
        </div>
      </section>

      <section className="container py-12 space-y-10">
        {dbCategories.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-navy-900 mb-4">
              Active Configured Categories ({dbCategories.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {dbCategories.map((cat) => (
                <Card key={cat.id}>
                  <CardContent className="p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-50 text-navy-700">
                      <CategoryIcon iconKey={cat.iconKey} />
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-navy-900">{cat.name}</h3>
                    {cat.departmentName && (
                      <p className="text-xs font-medium text-navy-600 mt-0.5">{cat.departmentName}</p>
                    )}
                    <p className="mt-2 text-sm text-muted-foreground">{cat.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-xl font-bold text-navy-900 mb-4">
            Supported Grievance Domains
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PUBLIC_SERVICE_CATEGORIES.map((cat) => (
              <Card key={cat.key} className="flex flex-col">
                <CardContent className="p-5 flex-1 flex flex-col">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-50 text-navy-700">
                    <CategoryIcon iconKey={cat.icon} />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-navy-900">{cat.name}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground flex-1">{cat.description}</p>
                  <Link
                    to="/submit-complaint"
                    className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-navy-600 hover:text-navy-900"
                  >
                    File a complaint <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-navy-900">Ready to report an issue?</h3>
            <p className="text-sm text-muted-foreground">
              Sign in as a citizen to receive a trackable reference number and live updates.
            </p>
          </div>
          <Button asChild>
            <Link to="/submit-complaint">Submit Complaint</Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
}
