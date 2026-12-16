import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { z } from 'zod';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { extractApiError } from '../lib/utils';
import { authApi } from '../services/auth.service';
import { useAuthStore } from '../store/authStore';
import { toast } from '../store/toastStore';

const registerFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(80, 'Full name is too long.'),
    email: z.string().trim().email('Please enter a valid work email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[a-z]/, 'Include at least one lowercase letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordRules = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'One uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
    { label: 'One lowercase letter (a-z)', met: /[a-z]/.test(password) },
    { label: 'One number (0-9)', met: /[0-9]/.test(password) },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    const parsed = registerFormSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
    });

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
      const data = await authApi.register(parsed.data);
      setSession({
        user: data.user,
        token: data.token,
        expiresAt: data.expiresAt,
      });
      toast.success('Account Created!', 'Welcome to Vighnotech HRMS. Your 2-hour session has started.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const { message, fieldErrors } = extractApiError(err, 'Registration failed.');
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

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl rounded-3xl bg-white shadow-xl border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#4D007D] via-[#5d1291] to-[#320054] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center font-extrabold text-sm">
                VT
              </div>
              <div>
                <p className="text-base font-extrabold tracking-tight">VIGHNOTECH</p>
                <p className="text-xs text-violet-200">HRMS Enterprise Dashboard</p>
              </div>
            </div>

            <h2 className="mt-10 text-2xl font-extrabold leading-tight">
              Create your HR Admin account in seconds.
            </h2>
            <p className="mt-3 text-sm text-violet-100/90 leading-relaxed">
              Get immediate access to candidate tracking, employee role administration, daily task
              attendance logs, and approved leave scheduling.
            </p>
          </div>

          <div className="mt-10 pt-5 border-t border-white/15 flex items-center gap-2 text-xs text-violet-200">
            <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
            <span>Every HR session automatically expires after 2 hours</span>
          </div>
        </div>

        {/* Right Register Form */}
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Register HR Account
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Complete the details below to set up your dashboard access.
            </p>

            {serverError && (
              <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <Input
                label="Full Name"
                name="fullName"
                placeholder="e.g. Priya Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={errors.fullName}
                leftIcon={<User className="h-4 w-4" />}
                required
              />

              <Input
                label="Work Email"
                name="email"
                type="email"
                placeholder="name@vighnotech.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                leftIcon={<Mail className="h-4 w-4" />}
                required
              />

              <Input
                label="Password"
                name="password"
                type="password"
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                leftIcon={<Lock className="h-4 w-4" />}
                required
              />

              {/* Live password rule checklist */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                {passwordRules.map((rule) => (
                  <div
                    key={rule.label}
                    className={`flex items-center gap-1.5 text-[11px] font-medium ${
                      rule.met ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        rule.met ? 'text-emerald-600' : 'text-slate-300'
                      }`}
                    />
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>

              <Input
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={errors.confirmPassword}
                leftIcon={<Lock className="h-4 w-4" />}
                required
              />

              <Button
                type="submit"
                size="lg"
                loading={submitting}
                className="w-full mt-2"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Create HR Account
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#4D007D] hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
