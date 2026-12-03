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
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-[#F5F6FA]">
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-[#E3E7F0] shadow-brand-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Side: Midnight Blue Brand Panel */}
        <div
          className="lg:col-span-5 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden"
          style={{
            background: 'linear-gradient(155deg, #14213D 0%, #1C2D56 68%, #263E70 100%)',
          }}
        >
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#635BDB]/25 blur-3xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-12 w-40 h-40 rounded-full bg-[#20B8C5]/15 blur-3xl pointer-events-none" />

          <div className="relative space-y-6">
            <Link to="/" className="inline-flex items-center space-x-2.5">
              <div className="h-9 w-9 rounded-xl bg-white flex items-center justify-center p-1 shadow-sm">
                <img src="/logo.png" alt="CloudForms" className="h-full w-full object-contain" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">CloudForms</span>
            </Link>

            <div className="pt-2 space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
                Start building forms for free.
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Launch your creator workspace with 5 free lifetime forms, 11 input field types, and structured Excel export.
              </p>
            </div>

            <div className="space-y-3 pt-2 text-xs sm:text-sm text-slate-200">
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#20B8C5] shrink-0" />
                <span>5 free lifetime form creations</span>
              </div>
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#20B8C5] shrink-0" />
                <span>11 field types including File, PAN &amp; Aadhaar</span>
              </div>
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#20B8C5] shrink-0" />
                <span>Live preview, custom themes &amp; share links</span>
              </div>
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#20B8C5] shrink-0" />
                <span>Upgrade to Pro anytime for unlimited access</span>
              </div>
            </div>
          </div>

          <div className="relative mt-8 pt-5 border-t border-white/10 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#20B8C5]">
              <ShieldCheck className="h-4 w-4" />
              <span>CloudRegex Infotech Pvt Ltd</span>
            </div>
            <p className="text-xs text-slate-300/85 leading-relaxed">
              No credit card required to get started. Respondents never need an account to submit forms.
            </p>
          </div>
        </div>

        {/* Right Side: Registration Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033]">
                Create your account
              </h2>
              <p className="text-xs sm:text-sm text-[#68738A]">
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
                  <div className="w-full border-t border-[#E3E7F0]" />
                </div>
                <div className="relative bg-white px-3 text-[11px] uppercase text-[#68738A] font-semibold tracking-wider">
                  Or register with email
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold text-[#172033]">
                  Full Name
                </Label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-[#68738A] pointer-events-none" />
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
                <Label htmlFor="email" className="text-xs font-semibold text-[#172033]">
                  Work / Personal Email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#68738A] pointer-events-none" />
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
                <Label htmlFor="password" className="text-xs font-semibold text-[#172033]">
                  Password (min. 6 characters)
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#68738A] pointer-events-none" />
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
                    className="absolute right-3.5 top-3 text-[#68738A] hover:text-[#635BDB] focus:outline-none cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className="text-xs font-semibold text-[#172033]">
                  Confirm Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#68738A] pointer-events-none" />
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

            <div className="pt-3 border-t border-[#E3E7F0] text-center text-xs text-[#68738A]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-[#635BDB] hover:text-[#5249CC] font-semibold hover:underline ml-1"
              >
                Sign In &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
