import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ShieldCheck, Mail, Phone, Info } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ConfigBanner } from '@/components/common/ConfigBanner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPathForRole } from '@/lib/utils';
import { INDEPENDENT_DISCLAIMER } from '@/lib/constants';
import { PORTAL_SUPPORT_EMAIL, PORTAL_SUPPORT_PHONE } from '@/lib/firebase';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/services', label: 'Services' },
  { to: '/submit-complaint', label: 'Submit Complaint' },
  { to: '/track', label: 'Track Complaint' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { profile } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Subtle top tricolor accent rule */}
      <div className="tricolor-rule" aria-hidden="true" />

      {/* Independent platform notice strip */}
      <div className="bg-navy-950 text-navy-100 text-[11px] sm:text-xs">
        <div className="container flex flex-wrap items-center justify-between gap-2 py-1.5">
          <div className="flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-saffron-500 shrink-0" />
            <span>
              Independent Public Grievance Management Platform — Not an officially operated government portal unless formally authorized.
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <Link to="/employee/login" className="hover:text-white transition-colors font-medium">
              Employee Login
            </Link>
            <Link to="/help" className="hover:text-white transition-colors">
              Help &amp; Support
            </Link>
          </div>
        </div>
      </div>

      <ConfigBanner />

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link to="/" className="shrink-0" aria-label="Civic AI Home">
            <BrandLogo />
          </Link>

          <nav className="hidden xl:flex items-center gap-1" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-navy-50 text-navy-900'
                      : 'text-slate-600 hover:bg-muted hover:text-navy-900'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            {profile ? (
              <Button asChild size="sm">
                <Link to={getDashboardPathForRole(profile.role)}>
                  <ShieldCheck className="h-4 w-4" />
                  Open Dashboard
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline" size="sm">
                  <Link to="/employee/login">Employee Login</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/login">Citizen Login</Link>
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex xl:hidden items-center justify-center rounded-md border border-border p-2 text-navy-900 hover:bg-muted"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-border bg-white shadow-elevated">
            <nav className="container flex flex-col gap-1 py-4" aria-label="Mobile navigation">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-2.5 text-sm font-medium',
                      isActive ? 'bg-navy-50 text-navy-900' : 'text-slate-700 hover:bg-muted'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-3 pt-3 border-t border-border flex flex-col sm:flex-row gap-2">
                {profile ? (
                  <Button asChild className="w-full" onClick={() => setMobileMenuOpen(false)}>
                    <Link to={getDashboardPathForRole(profile.role)}>Open Dashboard</Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild variant="outline" className="w-full" onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/employee/login">Employee Login</Link>
                    </Button>
                    <Button asChild className="w-full" onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/login">Citizen Login</Link>
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-navy-800 bg-navy-900 text-navy-100 mt-auto">
        <div className="container py-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <BrandLogo inverted />
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-navy-200">
                {INDEPENDENT_DISCLAIMER}
              </p>
              <div className="mt-4 flex flex-col sm:flex-row gap-3 text-sm text-navy-200">
                <span className="inline-flex items-center gap-2">
                  <Mail className="h-4 w-4 text-saffron-500" />
                  {PORTAL_SUPPORT_EMAIL}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Phone className="h-4 w-4 text-saffron-500" />
                  {PORTAL_SUPPORT_PHONE}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
                Portal Links
              </h4>
              <ul className="space-y-2 text-sm text-navy-200">
                <li><Link to="/about" className="hover:text-white transition-colors">About the Portal</Link></li>
                <li><Link to="/services" className="hover:text-white transition-colors">Public Service Categories</Link></li>
                <li><Link to="/submit-complaint" className="hover:text-white transition-colors">Submit a Complaint</Link></li>
                <li><Link to="/track" className="hover:text-white transition-colors">Track Your Complaint</Link></li>
                <li><Link to="/contact" className="hover:text-white transition-colors">Contact Information</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
                Policies &amp; Support
              </h4>
              <ul className="space-y-2 text-sm text-navy-200">
                <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-white transition-colors">Terms and Conditions</Link></li>
                <li><Link to="/help" className="hover:text-white transition-colors">Help and Support</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Citizen Login</Link></li>
                <li><Link to="/employee/login" className="hover:text-white transition-colors">Officer / Admin Login</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-navy-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-navy-300">
            <p>&copy; {new Date().getFullYear()} Civic AI Platform. Independent software implementation.</p>
            <p>All statistics are sourced live from the connected database.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
