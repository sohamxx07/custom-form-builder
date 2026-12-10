import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { GoogleLogin } from '@react-oauth/google';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertBanner } from '@/components/ui/page-states';
import {
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { register, loginWithGoogle, loading } = useAuth();
  const { toast } = useToast();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const navigate = useNavigate();

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setSuccess('');
    const idToken = credentialResponse.credential;
    if (!idToken) {
      setError('No credential received from Google.');
      return;
    }

    let recaptchaToken = null;
    if (executeRecaptcha) {
      try {
        recaptchaToken = await executeRecaptcha('google_login');
      } catch (captchaErr) {
        console.error('reCAPTCHA error during Google sign-up:', captchaErr);
      }
    }

    const result = await loginWithGoogle(idToken, null, recaptchaToken);
    if (result.success) {
      toast.success('Workspace ready!');
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
  };

  const handleGoogleError = () => {
    setError('Google Sign-Up was unsuccessful or cancelled.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    let recaptchaToken = null;
    if (executeRecaptcha) {
      try {
        recaptchaToken = await executeRecaptcha('register');
      } catch (captchaErr) {
        console.error('reCAPTCHA error during registration:', captchaErr);
      }
    }

    const result = await register(name.trim(), email.trim(), password, recaptchaToken);
    if (result.success) {
      setSuccess('Account created successfully! Redirecting to sign in...');
      toast.success('Account created! Redirecting to login.');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0B1220] text-[#F4F7FB] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Side: Full-Bleed Editorial Midnight Navy Canvas */}
      <div
        className="hidden lg:flex lg:col-span-5 p-10 xl:p-14 text-[#F4F7FB] flex-col justify-between relative overflow-hidden border-r border-[#29374A]"
        style={{
          background: 'linear-gradient(155deg, #0B1220 0%, #101A2B 60%, #151F30 100%)',
        }}
      >
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#6D9EFF]/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-16 w-56 h-56 rounded-full bg-[#45CDBB]/15 blur-3xl pointer-events-none" />

        <div className="relative space-y-8">
          <Link to="/" className="inline-flex items-center space-x-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#151F30] border border-[#29374A] flex items-center justify-center p-1 shadow-sm">
              <img src="/logo.png" alt="CloudForms" className="h-full w-full object-contain" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#F4F7FB]">CloudForms</span>
          </Link>

          <div className="space-y-3 max-w-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#45CDBB]">
              Free Forever Starter
            </p>
            <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight leading-[1.12]">
              Start building forms for free.
            </h1>
            <p className="text-sm text-[#9AA9BC] leading-relaxed">
              Launch your creator workspace with 5 free lifetime forms, 11 input field types, and structured Excel export.
            </p>
          </div>

          <div className="rounded-2xl border border-[#29374A] bg-[#151F30]/80 p-5 space-y-2.5 max-w-sm text-xs text-[#F4F7FB]/90">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#45CDBB] shrink-0" />
              <span>5 free lifetime form creations</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#45CDBB] shrink-0" />
              <span>11 field types including File, PAN &amp; Aadhaar</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#45CDBB] shrink-0" />
              <span>Live preview, custom themes &amp; share links</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#45CDBB] shrink-0" />
              <span>Upgrade to Pro anytime for unlimited access</span>
            </div>
          </div>
        </div>

        <div className="relative pt-6 border-t border-[#29374A] space-y-1.5 max-w-sm">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#45CDBB]">
            <ShieldCheck className="h-4 w-4" />
            <span>CloudRegex Infotech Pvt Ltd</span>
          </div>
          <p className="text-xs text-[#9AA9BC] leading-relaxed">
            No credit card required to get started. Respondents never need an account to submit forms.
          </p>
        </div>
      </div>

      {/* Right Side: Dark Premium Registration Stage */}
      <div className="lg:col-span-7 bg-[#101A2B] p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
        <div className="max-w-[420px] w-full mx-auto space-y-5">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#F4F7FB]">
              Create your account
            </h2>
            <p className="text-xs sm:text-sm text-[#9AA9BC]">
              Get started free as a form creator today.
            </p>
          </div>

            {error && (
              <AlertBanner variant="error" title="Registration error">
                {error}
              </AlertBanner>
            )}

            {success && (
              <AlertBanner variant="success" title="Success">
                {success}
              </AlertBanner>
            )}

            {/* Google Sign In / Sign Up */}
            <div className="space-y-3">
              <div className="flex justify-center w-full [&>div]:w-full">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  theme="outline"
                  size="large"
                  text="signup_with"
                  shape="rectangular"
                  width="100%"
                />
              </div>

              <div className="relative flex items-center justify-center my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#29374A]" />
                </div>
                <div className="relative bg-[#101A2B] px-3 text-[11px] uppercase text-[#9AA9BC] font-semibold tracking-wider">
                  Or register with email
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold text-slate-200">
                  Full Name
                </Label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
                  <Input
                    id="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    required
                    className="pl-10 h-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold text-slate-200">
                  Work / Personal Email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                    required
                    className="pl-10 h-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-xs font-semibold text-slate-200">
                  Password (min. 6 characters)
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="pl-10 pr-10 h-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-[#9AA9BC] hover:text-[#45CDBB] focus:outline-none cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className="text-xs font-semibold text-slate-200">
                  Confirm Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="pl-10 h-10"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 font-semibold mt-3 text-sm"
              >
                {loading ? (
                  <>
                    <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create Free Account
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </>
                )}
              </Button>
            </form>

            <div className="pt-3 border-t border-[#29374A] text-center text-xs text-[#9AA9BC]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-[#45CDBB] hover:text-[#6D9EFF] font-semibold hover:underline ml-1"
              >
                Sign In &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
  );
};

export default Register;
