import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import BrandLogo from '../../components/BrandLogo';

export default function AdminResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      showToast('Password updated. Please sign in.', 'success');
      navigate('/admin/login');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F7F3] px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <BrandLogo />
          <h1 className="font-serif text-2xl font-semibold mt-5">Set New Password</h1>
        </div>
        <form onSubmit={handleSubmit} className="ios-card p-7 space-y-4">
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New strong password (min 8 chars, 1 uppercase, 1 digit)"
            className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full rounded-xl bg-[#151817] text-white text-sm font-medium py-3"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
          <div className="text-center">
            <Link to="/admin/login" className="text-xs text-[#777B77]">
              Back to Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
