import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { extractApiError } from '../lib/utils';
import { authApi } from '../services/auth.service';
import { useAuthStore } from '../store/authStore';
import { toast } from '../store/toastStore';

const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid work email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setSession, sessionExpiredReason, clearExpiredReason } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    clearExpiredReason();

    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'general');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const data = await authApi.login(parsed.data);
      setSession({
        user: data.user,
        token: data.token,
        expiresAt: data.expiresAt,
      });
      toast.success('Welcome back!', `Signed in as ${data.user.fullName}. Session valid for 2 hours.`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const { message, fieldErrors } = extractApiError(err, 'Invalid credentials.');
      setServerError(message);
      if (Object.keys(fieldErrors).length > 0) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(fieldErrors)) {
          mapped[k] = v[0];
        }
        setErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail('hr@vighnotech.com');
    setPassword('Admin@123');
    setErrors({});
    setServerError('');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl rounded-3xl bg-white shadow-xl border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand Showcase */}
        <div className="lg:col-span-6 bg-gradient-to-br from-[#4D007D] via-[#5d1291] to-[#320054] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center font-extrabold text-sm">
                VT
              </div>
              <div>
                <p className="text-base font-extrabold tracking-tight">VIGHNOTECH</p>
                <p className="text-xs text-violet-200">HRMS Enterprise Dashboard</p>
              </div>
            </div>

            <h2 className="mt-10 text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
              Streamline hiring, employees, attendance & leaves in one workspace.
            </h2>
            <p className="mt-3 text-sm text-violet-100/90 leading-relaxed">
              Built on PostgreSQL & Express with ACID-safe candidate promotion, PDF document
              management, live attendance tracking, and an approved leave calendar.
            </p>

            <div className="mt-8 space-y-3">
              {[
                'Strict 2-hour JWT session with automatic logout',
                'One-click Candidate → Employee migration with details intact',
                'Interactive Leave Calendar synced exclusively with approved leaves',
                'Optimized multi-attribute search & filters across all modules',
              ].map((feature) => (
                <div key={feature} className="flex items-start gap-2.5 text-xs sm:text-sm text-violet-100">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 pt-5 border-t border-white/15 flex items-center gap-2 text-xs text-violet-200">
            <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
            <span>Secured with bcrypt password hashing & 2-hour JWT tokens</span>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Welcome to HRMS
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in with your HR account to manage your organization.
            </p>

            {sessionExpiredReason && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs text-amber-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <span>{sessionExpiredReason}</span>
              </div>
            )}

            {serverError && (
              <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <Input
                label="Email Address"
                name="email"
                type="email"
                placeholder="hr@vighnotech.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                leftIcon={<Mail className="h-4 w-4" />}
                autoComplete="email"
                required
              />

              <Input
                label="Password"
                name="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                leftIcon={<Lock className="h-4 w-4" />}
                autoComplete="current-password"
                required
              />

              <Button
                type="submit"
                size="lg"
                loading={submitting}
                className="w-full mt-2"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Sign In to Dashboard
              </Button>
            </form>

            {/* Helpful demo box for evaluators */}
            <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <p className="font-semibold text-slate-800">Demo HR Account</p>
                <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                  hr@vighnotech.com / Admin@123
                </p>
              </div>
              <Button variant="secondary" size="sm" type="button" onClick={fillDemoCredentials}>
                Autofill
              </Button>
            </div>

            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an HR account?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#4D007D] hover:underline"
              >
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
