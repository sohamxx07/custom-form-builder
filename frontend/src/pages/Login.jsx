import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Cloud,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  Star,
} from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { login, loginWithGoogle, loading } = useAuth();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const navigate = useNavigate();

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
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
        console.error('reCAPTCHA error during Google sign-in:', captchaErr);
      }
    }

    const result = await loginWithGoogle(idToken, null, recaptchaToken);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
  };

  const handleGoogleError = () => {
    setError('Google Sign-In was unsuccessful or cancelled.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    let recaptchaToken = null;
    if (executeRecaptcha) {
      try {
        recaptchaToken = await executeRecaptcha('login');
      } catch (captchaErr) {
        console.error('reCAPTCHA error during login:', captchaErr);
      }
    }

    const result = await login(email, password, recaptchaToken);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-[#F1EEFF]">
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-[#E3DCFF] shadow-brand-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Side: Brand & Value Proposition Banner */}
        <div
          className="lg:col-span-5 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden"
          style={{
            background: 'linear-gradient(155deg, #21145C 0%, #5428D8 65%, #3978E8 100%)',
          }}
        >
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative space-y-6">
            <Link to="/" className="inline-flex items-center space-x-2.5">
              <div className="h-9 w-9 rounded-xl bg-white flex items-center justify-center font-bold shadow-md p-0.5">
                <img src="/logo.png" alt="CloudForms" className="h-full w-full object-contain" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">CloudForms</span>
            </Link>

            <div className="pt-4 space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                Welcome back to your workspace.
              </h2>
              <p className="text-xs sm:text-sm text-indigo-100/80 leading-relaxed">
                Log in to create interactive forms, configure custom input fields, and inspect real-time respondent analytics.
              </p>
            </div>

            <div className="space-y-3 pt-2 text-xs sm:text-sm text-indigo-100">
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Manage draft & published forms</span>
              </div>
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Search and filter respondent submissions</span>
              </div>
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Instant live share links for anyone</span>
              </div>
            </div>
          </div>

          {/* Social Proof / Testimonial Box */}
          <div className="relative mt-8 pt-6 border-t border-white/10 space-y-2">
            <div className="flex text-amber-400 space-x-0.5">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
              ))}
            </div>
            <p className="text-xs text-indigo-100 italic leading-relaxed">
              "CloudForms makes designing forms and inspecting responses lightning fast."
            </p>
            <p className="text-[11px] text-indigo-300 font-semibold">— Sarah K., Product Team Lead</p>
          </div>
        </div>

        {/* Right Side: Sign In Form */}
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-2xl font-bold tracking-tight text-[#19164B]">
                Sign In to CloudForms
              </h3>
              <p className="text-xs sm:text-sm text-[#5E5B85]">
                Enter your registered credentials to access your dashboard
              </p>
            </div>

            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-xl flex items-start space-x-2.5 animate-in fade-in duration-150">
                <span className="text-sm font-bold">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Google Sign In */}
            <div className="space-y-3">
              <div className="flex justify-center w-full [&>div]:w-full">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  theme="outline"
                  size="large"
                  text="continue_with"
                  shape="rectangular"
                  width="100%"
                />
              </div>

              <div className="relative flex items-center justify-center my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E3DCFF]" />
                </div>
                <div className="relative bg-white px-3 text-xs uppercase text-[#7C78A6] font-semibold tracking-wider">
                  Or sign in with email
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold text-[#19164B]">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#7C78A6] pointer-events-none" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    className="pl-10 h-10 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs font-semibold text-[#19164B]">
                    Password
                  </Label>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#7C78A6] pointer-events-none" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="pl-10 pr-10 h-10 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-[#7C78A6] hover:text-[#5428D8] focus:outline-none cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="brand"
                disabled={loading}
                className="w-full h-11 rounded-xl font-semibold mt-2 text-sm"
              >
                {loading ? (
                  <>
                    <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to Dashboard
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </>
                )}
              </Button>
            </form>

            <div className="pt-4 border-t border-[#F1EEFF] text-center text-xs text-[#5E5B85]">
              Don't have an account yet?{' '}
              <Link
                to="/register"
                className="text-[#5428D8] hover:text-[#461EC0] font-bold hover:underline ml-1"
              >
                Create an account &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
