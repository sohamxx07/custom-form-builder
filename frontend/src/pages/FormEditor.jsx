import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import WorkspaceShell from '../components/WorkspaceShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  FileText,
  Save,
  ArrowRight,
  Loader2,
  Sparkles,
  AlertCircle,
  Layers,
  Palette,
  Rocket,
  ShieldCheck,
  Sliders,
} from 'lucide-react';

const FormEditor = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditing);
  const [error, setError] = useState('');
  const [quotaReached, setQuotaReached] = useState(false);
  const [quotaMessage, setQuotaMessage] = useState('');

  useEffect(() => {
    if (!isEditing) {
      api
        .get('/subscriptions/current')
        .then((res) => {
          const usage = res.data?.data?.usage;
          const sub = res.data?.data?.subscription;
          if (!sub?.isPro && usage && usage.canCreateForm === false) {
            setQuotaReached(true);
            setQuotaMessage(
              'Free plan lifetime form limit reached (5 forms max). Upgrade to CloudForms Pro for unlimited forms.'
            );
          }
        })
        .catch((err) => console.warn('Could not check quota upfront:', err));
    }
  }, [isEditing]);

  useEffect(() => {
    if (isEditing) {
      const fetchForm = async () => {
        try {
          const response = await api.get(`/forms/${id}`);
          const form = response.data.data;
          setTitle(form.title || '');
          setDescription(form.description || '');
        } catch (err) {
          setError(err.response?.data?.message || 'Failed to load form details.');
        } finally {
          setFetching(false);
        }
      };
      fetchForm();
    }
  }, [id, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Form title is required.');
      return;
    }

    setLoading(true);
    try {
      if (isEditing) {
        await api.put(`/forms/${id}`, { title, description });
        navigate(`/forms/${id}/builder`);
      } else {
        const response = await api.post('/forms', { title, description });
        const createdForm = response.data.data;
        // Promptly redirect directly into the field builder for smooth form workflow
        navigate(`/forms/${createdForm.id}/builder`);
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Failed to save form.';
      const errCode = err.response?.data?.code;
      if (
        err.response?.status === 403 &&
        (errCode === 'PLAN_LIMIT_REACHED' || errMsg.includes('Free plan lifetime form limit'))
      ) {
        setQuotaReached(true);
        setQuotaMessage(errMsg);
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <WorkspaceShell activeFormId={id}>
        <div className="min-h-[65vh] flex flex-col justify-center items-center px-4">
          <div className="h-12 w-12 rounded-2xl bg-white border border-[#E3DCFF] shadow-card flex items-center justify-center mb-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#5428D8]" />
          </div>
          <p className="text-[#19164B] text-sm font-semibold">Loading form workspace...</p>
        </div>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell activeFormId={isEditing ? id : null} activeFormTitle={title}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Back Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to={isEditing ? `/forms/${id}/builder` : '/dashboard'}
            className="inline-flex items-center text-xs sm:text-sm font-semibold text-[#5E5B85] hover:text-[#5428D8] transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {isEditing ? 'Back to Form Builder' : 'Back to Dashboard'}
          </Link>
        </div>

        {/* Hero Banner Card */}
        <div
          className="relative rounded-2xl px-6 py-6 sm:px-8 sm:py-7 text-white overflow-hidden shadow-brand"
          style={{
            background: 'linear-gradient(135deg, #5428D8 0%, #4450E2 58%, #3978E8 100%)',
          }}
        >
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
                <FileText className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/20">
                    {isEditing ? 'Form Settings' : 'Step 1 of 2'}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1.5">
                  {isEditing ? 'Edit Form Information' : 'Create New Custom Form'}
                </h1>
                <p className="text-xs sm:text-sm text-indigo-100/90 mt-0.5">
                  {isEditing
                    ? 'Update the title and instructions shown to your respondents.'
                    : 'Name your form and add optional instructions, then jump straight into the Field Studio.'}
                </p>
              </div>
            </div>

            {isEditing && (
              <Link to={`/forms/${id}/builder`} className="shrink-0">
                <button
                  type="button"
                  className="h-9 px-4 rounded-full bg-white text-[#19164B] hover:bg-[#F1EEFF] font-semibold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Sliders className="h-3.5 w-3.5 text-[#5428D8]" />
                  Open Field Studio
                </button>
              </Link>
            )}
          </div>
        </div>

        {/* Main Grid: Form Card + Guidance Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Details Card */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E3DCFF] shadow-card overflow-hidden">
            <div className="px-6 py-5 border-b border-[#F1EEFF] bg-[#FAF9FF]/70 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#19164B]">
                  Form Workspace Details
                </h2>
                <p className="text-xs text-[#5E5B85] mt-0.5">
                  Respondents see these details at the top of your published form.
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {quotaReached && (
                <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 space-y-3">
                  <div className="flex items-start space-x-2.5">
                    <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sm">Form Creation Quota Reached</p>
                      <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                        {quotaMessage ||
                          'You have reached the 5-form lifetime limit on the Free plan. Note: Deleting forms does not restore this quota. Upgrade to CloudForms Pro for unlimited form creations.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      type="button"
                      onClick={() => navigate('/pricing')}
                      className="text-xs h-9 px-4"
                    >
                      <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                      Upgrade to CloudForms Pro
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate('/dashboard')}
                      className="text-xs h-9 px-4"
                    >
                      Back to Dashboard
                    </Button>
                  </div>
                </div>
              )}

              {error && !quotaReached && (
                <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl flex items-start space-x-2">
                  <span>⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="form-title" className="text-xs sm:text-sm font-bold text-[#19164B]">
                      Form Title <span className="text-rose-500">*</span>
                    </Label>
                    <span className="text-[11px] font-medium text-[#8E8AB0]">
                      {title.length}/120
                    </span>
                  </div>
                  <Input
                    id="form-title"
                    type="text"
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Employee Onboarding & KYC Form"
                    required
                    className="h-11 rounded-xl text-sm bg-[#FAF9FF]"
                  />
                  <p className="text-[11px] text-[#5E5B85]">
                    Choose a clear, descriptive title so respondents immediately understand the form&apos;s purpose.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="form-desc" className="text-xs sm:text-sm font-bold text-[#19164B]">
                      Form Description &amp; Instructions{' '}
                      <span className="text-[#8E8AB0] font-normal">(Optional)</span>
                    </Label>
                  </div>
                  <Textarea
                    id="form-desc"
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share helpful instructions, estimated completion time, or document requirements for respondents..."
                    className="rounded-xl text-sm bg-[#FAF9FF]"
                  />
                </div>

                <div className="pt-5 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[#F1EEFF]">
                  <Link to={isEditing ? `/forms/${id}/builder` : '/dashboard'}>
                    <Button variant="outline" type="button" className="w-full sm:w-auto h-10 px-5">
                      Cancel
                    </Button>
                  </Link>
                  <Button
                    type="submit"
                    disabled={loading || (!isEditing && quotaReached)}
                    size="lg"
                    className="w-full sm:w-auto h-11 px-7 font-bold shadow-md shadow-[#5428D8]/25"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {isEditing ? 'Saving Changes...' : 'Initializing Studio...'}
                      </>
                    ) : isEditing ? (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Save &amp; Return to Builder
                      </>
                    ) : (
                      <>
                        Continue to Field Studio
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Guidance Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-[#E3DCFF] shadow-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-[#F1EEFF] text-[#5428D8] flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-[#19164B]">Quick Setup Flow</h3>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex items-start gap-3">
                  <span className="h-6 w-6 rounded-full bg-[#5428D8] text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                    1
                  </span>
                  <div>
                    <p className="font-bold text-[#19164B]">Initialize Form</p>
                    <p className="text-[#5E5B85] mt-0.5 leading-relaxed">
                      Set your title and respondent instructions. Forms start safely in draft mode.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="h-6 w-6 rounded-full bg-[#F1EEFF] text-[#5428D8] border border-[#DDD6FE] font-bold flex items-center justify-center shrink-0 text-[11px]">
                    2
                  </span>
                  <div>
                    <p className="font-bold text-[#19164B] flex items-center gap-1.5">
                      Add Custom Fields
                      <Layers className="h-3.5 w-3.5 text-[#5428D8]" />
                    </p>
                    <p className="text-[#5E5B85] mt-0.5 leading-relaxed">
                      Pick from 11+ field types including file uploads, dropdowns, PAN, and Aadhaar.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="h-6 w-6 rounded-full bg-[#F1EEFF] text-[#5428D8] border border-[#DDD6FE] font-bold flex items-center justify-center shrink-0 text-[11px]">
                    3
                  </span>
                  <div>
                    <p className="font-bold text-[#19164B] flex items-center gap-1.5">
                      Theme &amp; Publish
                      <Palette className="h-3.5 w-3.5 text-[#3978E8]" />
                    </p>
                    <p className="text-[#5E5B85] mt-0.5 leading-relaxed">
                      Customize colors, fonts, and presets, preview across devices, and share your link.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#21145C] text-white p-5 space-y-2.5 shadow-card">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Enterprise Protection Built-In</span>
              </div>
              <p className="text-xs text-indigo-100/85 leading-relaxed">
                Public submissions are protected by invisible Google reCAPTCHA v3 bot defense and AES-256-GCM encryption for sensitive identity fields.
              </p>
            </div>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
};

export default FormEditor;
