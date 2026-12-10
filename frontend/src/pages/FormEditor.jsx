import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader, AlertBanner, LoadingState } from '@/components/ui/page-states';
import {
  ArrowLeft,
  Save,
  ArrowRight,
  Loader2,
  Sparkles,
  Layers,
  Palette,
  ShieldCheck,
  Sliders,
} from 'lucide-react';

const FormEditor = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();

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
        toast.success('Form details updated.');
        navigate(`/forms/${id}/builder`);
      } else {
        const response = await api.post('/forms', { title, description });
        const createdForm = response.data.data;
        try {
          if (!window.localStorage.getItem('cf_milestone_first_form')) {
            window.localStorage.setItem('cf_milestone_first_form', '1');
            toast.success('Milestone: First form created! Drag fields in Studio to build it.');
          } else {
            toast.success('Form created! Add fields in Studio.');
          }
        } catch {
          toast.success('Form created! Add fields in Studio.');
        }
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
      <WorkspaceShell activeFormId={id} pageTitle="Form Settings">
        <div className="max-w-5xl mx-auto">
          <LoadingState label="Loading form settings..." />
        </div>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell
      activeFormId={isEditing ? id : null}
      activeFormTitle={title}
      pageTitle={isEditing ? 'Form Settings' : 'Create Form'}
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to={isEditing ? `/forms/${id}/builder` : '/dashboard'}
            className="inline-flex items-center text-xs sm:text-sm font-semibold text-[#9AA9BC] hover:text-[#45CDBB] transition-colors duration-micro"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {isEditing ? 'Back to Form Studio' : 'Back to Dashboard'}
          </Link>
        </div>

        <PageHeader
          title={isEditing ? 'Edit Form Information' : 'Create New Custom Form'}
          description={
            isEditing
              ? 'Update the title and instructions shown to your respondents.'
              : 'Name your form and add optional instructions, then jump straight into the Field Studio.'
          }
          badge={
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#45CDBB]/12 text-[#45CDBB] border border-[#45CDBB]/25">
              {isEditing ? 'Form Settings' : 'Step 1 of 2'}
            </span>
          }
          actions={
            isEditing ? (
              <Button asChild variant="secondary" size="sm">
                <Link to={`/forms/${id}/builder`}>
                  <Sliders className="h-3.5 w-3.5 text-[#45CDBB]" />
                  <span>Open Field Studio</span>
                </Link>
              </Button>
            ) : null
          }
        />

        {/* Main Grid: Form Details Card + Guidance Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-[#151F30] rounded-xl border border-[#29374A] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#29374A] bg-[#101A2B]">
              <h2 className="font-display text-base font-semibold text-[#F4F7FB]">Form Workspace Details</h2>
              <p className="text-xs text-[#9AA9BC] mt-0.5">
                Respondents see these details at the top of your published form.
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              {quotaReached && (
                <AlertBanner
                  variant="error"
                  title="Form Creation Quota Reached"
                  action={
                    <div className="flex flex-wrap items-center gap-2">
                      <Button type="button" size="sm" onClick={() => navigate('/pricing')}>
                        <Sparkles className="h-3.5 w-3.5 mr-1" />
                        Upgrade to Pro
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/dashboard')}
                      >
                        Dashboard
                      </Button>
                    </div>
                  }
                >
                  {quotaMessage ||
                    'You have reached the 5-form lifetime limit on the Free plan. Deleting forms does not restore this quota. Upgrade to CloudForms Pro for unlimited form creations.'}
                </AlertBanner>
              )}

              {error && !quotaReached && (
                <AlertBanner variant="error" title="Could not save form">
                  {error}
                </AlertBanner>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="form-title" className="text-xs sm:text-sm font-semibold text-[#F4F7FB]">
                      Form Title <span className="text-[#EF747B]">*</span>
                    </Label>
                    <span className="text-[11px] font-mono font-medium text-[#9AA9BC]">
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
                    className="h-11 text-sm"
                  />
                  <p className="text-[11px] text-[#9AA9BC]">
                    Choose a clear, descriptive title so respondents immediately understand the form&apos;s purpose.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="form-desc" className="text-xs sm:text-sm font-semibold text-[#F4F7FB]">
                    Form Description &amp; Instructions{' '}
                    <span className="text-[#9AA9BC] font-normal">(Optional)</span>
                  </Label>
                  <Textarea
                    id="form-desc"
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share helpful instructions, estimated completion time, or document requirements for respondents..."
                    className="text-sm"
                  />
                </div>

                <div className="pt-5 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-[#29374A]">
                  <Button asChild variant="outline" type="button" className="w-full sm:w-auto">
                    <Link to={isEditing ? `/forms/${id}/builder` : '/dashboard'}>Cancel</Link>
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading || (!isEditing && quotaReached)}
                    size="lg"
                    className="w-full sm:w-auto font-semibold"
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
            <div className="bg-[#151F30] rounded-xl border border-[#29374A] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-[#45CDBB]/12 border border-[#45CDBB]/25 text-[#45CDBB] flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h3 className="font-display text-sm font-semibold text-[#F4F7FB]">Quick Setup Flow</h3>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex items-start gap-3">
                  <span className="h-6 w-6 rounded-full bg-[#45CDBB] text-[#0B1220] font-mono font-bold flex items-center justify-center shrink-0 text-[11px]">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-[#F4F7FB]">Initialize Form</p>
                    <p className="text-[#9AA9BC] mt-0.5 leading-relaxed">
                      Set your title and respondent instructions. Forms start safely in draft mode.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="h-6 w-6 rounded-full bg-[#6D9EFF]/12 text-[#6D9EFF] border border-[#6D9EFF]/25 font-mono font-bold flex items-center justify-center shrink-0 text-[11px]">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-[#F4F7FB] flex items-center gap-1.5">
                      Add Custom Fields
                      <Layers className="h-3.5 w-3.5 text-[#6D9EFF]" />
                    </p>
                    <p className="text-[#9AA9BC] mt-0.5 leading-relaxed">
                      Pick from 11 field types including file uploads, dropdowns, PAN, and Aadhaar.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="h-6 w-6 rounded-full bg-[#35C98A]/12 text-[#35C98A] border border-[#35C98A]/25 font-mono font-bold flex items-center justify-center shrink-0 text-[11px]">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-[#F4F7FB] flex items-center gap-1.5">
                      Theme &amp; Publish
                      <Palette className="h-3.5 w-3.5 text-[#35C98A]" />
                    </p>
                    <p className="text-[#9AA9BC] mt-0.5 leading-relaxed">
                      Customize colors, fonts, and presets, preview across devices, and share your link.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#101A2B] border border-[#29374A] text-[#F4F7FB] p-5 space-y-2">
              <div className="flex items-center gap-2 text-[#45CDBB] text-xs font-semibold">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Protection Built-In</span>
              </div>
              <p className="text-xs text-[#9AA9BC] leading-relaxed">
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
