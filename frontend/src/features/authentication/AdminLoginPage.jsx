import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Lock } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

const schema = z.object({
  identifier: z.string().trim().min(2, 'Enter your username or admin email.'),
  password: z.string().min(6, 'Password is required.')
});

export default function AdminLoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await login(data);
      showToast('Signed in to Aadhi Aanandha Palace Management', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F7F3] px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center flex flex-col items-center">
          <BrandLogo />
          <h1 className="font-serif text-2xl font-semibold text-[#171A19] mt-6">
            Lodge Management Portal
          </h1>
          <p className="text-xs text-[#777B77] mt-1">
            Authorized staff and property administrators only
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="ios-card p-7 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[#777B77] mb-1.5">
              Username or Email
            </label>
            <input
              {...register('identifier')}
              type="text"
              autoComplete="username"
              placeholder="Lodge"
              className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
            />
            {errors.identifier && (
              <p className="text-xs text-[#C94B4B] mt-1">{errors.identifier.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#777B77] mb-1.5">Password</label>
            <input
              {...register('password')}
              type="password"
              autoComplete="current-password"
              className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
            />
            {errors.password && (
              <p className="text-xs text-[#C94B4B] mt-1">{errors.password.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between text-xs">
            <Link to="/" className="text-[#777B77] hover:text-[#171A19]">
              ← Back to Website
            </Link>
            <Link to="/admin/forgot-password" className="text-[#9E7F4B] hover:underline font-medium">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#151817] hover:bg-[#2a2f2d] text-white text-sm font-medium py-3.5 transition"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4 text-[#B99A64]" />
            )}
            <span>Sign In</span>
          </button>
        </form>

        <p className="text-center text-[11px] text-[#777B77]">
          Aadhi Aanandha Palace • CODEVAP TECHNOLOGIES
        </p>
      </div>
    </div>
  );
}
