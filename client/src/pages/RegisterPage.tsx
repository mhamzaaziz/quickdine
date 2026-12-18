import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'user' | 'owner'>('user');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const user = await register({ name, email, password, role, phone: phone || undefined });
      navigate(user.role === 'owner' ? '/owner' : '/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-[#E6DFD3] bg-white p-7 sm:p-8 shadow-sm">
        <h1 className="font-display text-3xl font-semibold text-[#1C1917]">Join QuickDine</h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Create a diner profile or register as a restaurant owner.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
              Account Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('user')}
                className={`rounded-xl border py-2.5 px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  role === 'user'
                    ? 'border-[#B84A27] bg-[#FDF2EE] text-[#B84A27]'
                    : 'border-[#E6DFD3] bg-[#FAF7F2] text-[#57534E]'
                }`}
              >
                Diner (Book Tables)
              </button>
              <button
                type="button"
                onClick={() => setRole('owner')}
                className={`rounded-xl border py-2.5 px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  role === 'owner'
                    ? 'border-[#B84A27] bg-[#FDF2EE] text-[#B84A27]'
                    : 'border-[#E6DFD3] bg-[#FAF7F2] text-[#57534E]'
                }`}
              >
                Restaurant Owner
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
              Phone (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1-415-555-0199"
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-3 text-xs font-medium text-[#991B1B]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#B84A27] py-2.5 text-sm font-semibold text-white hover:bg-[#9E3C1D] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#57534E]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#B84A27] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
