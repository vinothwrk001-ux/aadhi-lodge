import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import BrandLogo from '../../components/BrandLogo';

export default function AdminForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      showToast('Password reset instructions sent if the account exists.', 'success');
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
          <h1 className="font-serif text-2xl font-semibold mt-5">Reset Admin Password</h1>
        </div>
        <form onSubmit={handleSubmit} className="ios-card p-7 space-y-4">
          {sent ? (
            <p className="text-sm text-[#248A59]">
              If your email matches an active administrator account, a reset link has been dispatched via SMTP.
            </p>
          ) : (
            <>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Administrator email"
                className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#151817] text-white text-sm font-medium py-3"
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </>
          )}
          <div className="text-center pt-2">
            <Link to="/admin/login" className="text-xs text-[#777B77] hover:text-[#171A19]">
              Return to Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
