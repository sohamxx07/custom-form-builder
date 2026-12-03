import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit,
  Eye,
  Rocket,
  BarChart3,
  Copy,
  Check,
  ExternalLink,
  Layers,
  FileUp,
  Type,
  Mail,
  Hash,
  AlignLeft,
  ListFilter,
  CheckSquare,
  Radio,
  Calendar,
  CalendarDays,
  Upload,
  Palette,
  CreditCard,
  Fingerprint,
  GripVertical,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  SlidersHorizontal,
  SquarePen,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { getFieldIconComponent, AVAILABLE_FIELD_ICONS } from '../lib/fieldIcons';

const SUPPORTED_FIELD_TYPES = [
  { value: 'text', label: 'Single-line Text', icon: Type, desc: 'Short text', category: 'Basic Inputs' },
  { value: 'email', label: 'Email Address', icon: Mail, desc: 'name@mail.com', category: 'Basic Inputs' },
  { value: 'number', label: 'Number', icon: Hash, desc: 'Numeric values', category: 'Basic Inputs' },
  { value: 'textarea', label: 'Paragraph', icon: AlignLeft, desc: 'Long answers', category: 'Basic Inputs' },
  { value: 'date', label: 'Date', icon: Calendar, desc: 'Date picker', category: 'Basic Inputs' },
  { value: 'select', label: 'Dropdown Select', icon: ListFilter, desc: 'Single select', category: 'Selection & Upload' },
  { value: 'radio', label: 'Multiple Choice', icon: Radio, desc: 'One choice', category: 'Selection & Upload' },
  { value: 'checkbox', label: 'Checkboxes', icon: CheckSquare, desc: 'Multi-select', category: 'Selection & Upload' },
  { value: 'file', label: 'File Upload', icon: FileUp, desc: 'Docs & images', category: 'Selection & Upload' },
  { value: 'pan', label: 'PAN Card', icon: CreditCard, desc: 'ABCDE1234F', category: 'Encrypted KYC' },
  { value: 'aadhaar', label: 'Aadhaar UID', icon: Fingerprint, desc: '12-digit UID', category: 'Encrypted KYC' },
];

const FIELD_CATEGORIES = ['Basic Inputs', 'Selection & Upload', 'Encrypted KYC'];

const CHOICE_TYPES = ['select', 'radio', 'checkbox'];

const AVAILABLE_EXTENSIONS = [
  'PDF',
  'JPG',
  'JPEG',
  'PNG',
  'WEBP',
  'DOC',
  'DOCX',
  'XLS',
  'XLSX',
];

const PRESET_FILE_SIZES = [2, 5, 10, 20];

const FormBuilder = () => {
  const { formId } = useParams();
  const { toast } = useToast();
  const labelInputRef = useRef(null);
  const leftPanelBodyRef = useRef(null);

  const [form, setForm] = useState(null);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Field Editor State
  const [editingFieldId, setEditingFieldId] = useState(null);
  const [label, setLabel] = useState('');
  const [type, setType] = useState('text');
  const [placeholder, setPlaceholder] = useState('');
  const [required, setRequired] = useState(false);
  const [options, setOptions] = useState(['Option 1', 'Option 2']);
  const [sortOrder, setSortOrder] = useState(0);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  // File Upload Specific Configuration State
  const [allowedExtensions, setAllowedExtensions] = useState(['PDF', 'JPG', 'PNG']);
  const [maxFileSizeMB, setMaxFileSizeMB] = useState(5);
  const [customIcon, setCustomIcon] = useState('auto');

  const [submittingField, setSubmittingField] = useState(false);
  const [fieldError, setFieldError] = useState('');

  // Drag & Drop Ordering State
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [reordering, setReordering] = useState(false);

  // Publishing State
  const [publishing, setPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState('');
  const [publishError, setPublishError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Delete Field Modal
  const [fieldToDelete, setFieldToDelete] = useState(null);

  // Load Form and Fields
  const loadFormData = async () => {
    setLoading(true);
    setError('');
    try {
      const [formRes, fieldsRes] = await Promise.all([
        api.get(`/forms/${formId}`),
        api.get(`/forms/${formId}/fields`),
      ]);
      setForm(formRes.data.data);
      const fetchedFields = (fieldsRes.data.data || []).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      );
      setFields(fetchedFields);
      setSortOrder(fetchedFields.length);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load form details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFormData();
  }, [formId]);

  useEffect(() => {
    if (!loading && leftPanelBodyRef.current) {
      leftPanelBodyRef.current.scrollTop = 0;
    }
  }, [loading]);

  // Handle Form Publishing
  const handlePublishForm = async () => {
    if (fields.length === 0) {
      setPublishError('Cannot publish an empty form. Please add at least one field first.');
      return;
    }

    setPublishing(true);
    setPublishError('');
    setPublishSuccess('');

    try {
      const response = await api.post(`/forms/${formId}/publish`);
      setForm(response.data.data);
      const msg = response.data.message || 'Form published successfully!';
      setPublishSuccess(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to publish form. Please try again.';
      setPublishError(msg);
      toast.error(msg);
    } finally {
      setPublishing(false);
    }
  };

  // Copy public link
  const copyPublicLink = () => {
    if (!form?.slug) return;
    const publicUrl = `${window.location.origin}/public/forms/${form.slug}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(publicUrl).then(() => {
        setCopiedLink(true);
        toast.success('Public link copied to clipboard.');
        setTimeout(() => setCopiedLink(false), 2500);
      });
    }
  };

  // Reset form builder editor fields
  const resetFieldEditor = () => {
    setEditingFieldId(null);
    setLabel('');
    setType('text');
    setPlaceholder('');
    setRequired(false);
    setOptions(['Option 1', 'Option 2']);
    setAllowedExtensions(['PDF', 'JPG', 'PNG']);
    setMaxFileSizeMB(5);
    setCustomIcon('auto');
    setSortOrder(fields.length);
    setFieldError('');
    setAdvancedOpen(false);
    if (leftPanelBodyRef.current) {
      leftPanelBodyRef.current.scrollTop = 0;
    }
  };

  // Populate editor with existing field for update
  const startEditingField = (field) => {
    setEditingFieldId(field.id);
    setLabel(field.label);
    setType(field.type);
    setPlaceholder(field.placeholder || '');
    setRequired(Boolean(field.required));
    setSortOrder(field.sortOrder ?? 0);
    setCustomIcon(field.options?.icon || field.icon || 'auto');
    setFieldError('');
    setAdvancedOpen(Boolean(field.placeholder));

    if (field.type === 'file' && field.options && typeof field.options === 'object') {
      const exts = Array.isArray(field.options.allowedExtensions)
        ? field.options.allowedExtensions.map((e) => String(e).toUpperCase())
        : ['PDF', 'JPG', 'PNG'];
      setAllowedExtensions(exts);
      setMaxFileSizeMB(field.options.maxFileSizeMB || 5);
    } else if (CHOICE_TYPES.includes(field.type)) {
      setOptions(Array.isArray(field.options) ? field.options : ['Option 1', 'Option 2']);
    } else {
      setOptions(['Option 1', 'Option 2']);
      setAllowedExtensions(['PDF', 'JPG', 'PNG']);
      setMaxFileSizeMB(5);
    }

    if (window.innerWidth < 1024) {
      window.scrollTo({ top: 100, behavior: 'smooth' });
    }
    if (leftPanelBodyRef.current) {
      leftPanelBodyRef.current.scrollTop = 0;
    }
    setTimeout(() => labelInputRef.current?.focus({ preventScroll: true }), 100);
  };

  // Persist reordered fields using existing PUT endpoint
  const persistFieldOrder = async (reorderedList) => {
    const normalized = reorderedList.map((f, index) => ({ ...f, sortOrder: index }));
    setFields(normalized);
    setReordering(true);
    try {
      await Promise.all(
        normalized.map((f) =>
          api.put(`/forms/${formId}/fields/${f.id}`, {
            label: f.label,
            type: f.type,
            placeholder: f.placeholder || null,
            required: Boolean(f.required),
            sortOrder: f.sortOrder,
            options: f.options ?? null,
          })
        )
      );
    } catch (err) {
      console.error('Failed to persist field order:', err);
      setFieldError('Could not save the new field order. Reloading...');
      loadFormData();
    } finally {
      setReordering(false);
    }
  };

  const handleDragStart = (index) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (dropIndex) => {
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }
    const updated = [...fields];
    const [movedItem] = updated.splice(draggedIndex, 1);
    updated.splice(dropIndex, 0, movedItem);
    setDraggedIndex(null);
    setDragOverIndex(null);
    persistFieldOrder(updated);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const moveFieldByStep = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const updated = [...fields];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, moved);
    persistFieldOrder(updated);
  };

  // Toggle allowed extension selection
  const toggleExtension = (ext) => {
    if (allowedExtensions.includes(ext)) {
      if (allowedExtensions.length === 1) {
        setFieldError('At least one file extension must remain selected.');
        return;
      }
      setFieldError('');
      setAllowedExtensions(allowedExtensions.filter((e) => e !== ext));
    } else {
      setFieldError('');
      setAllowedExtensions([...allowedExtensions, ext]);
    }
  };

  const selectAllExtensions = () => {
    setAllowedExtensions([...AVAILABLE_EXTENSIONS]);
    setFieldError('');
  };

  const selectImagesOnly = () => {
    setAllowedExtensions(['JPG', 'JPEG', 'PNG', 'WEBP']);
    setFieldError('');
  };

  // Handle Option Changes for Choice Fields
  const handleOptionChange = (index, value) => {
    const updated = [...options];
    updated[index] = value;
    setOptions(updated);
  };

  const addOption = () => {
    setOptions([...options, `Option ${options.length + 1}`]);
  };

  const removeOption = (index) => {
    if (options.length <= 1) return;
    setOptions(options.filter((_, i) => i !== index));
  };

  // Submit Add / Update Field
  const handleSaveField = async (e) => {
    e.preventDefault();
    setFieldError('');

    if (!label.trim()) {
      setFieldError('Field label is required.');
      return;
    }

    let fieldOptions = null;

    if (type === 'file') {
      if (!allowedExtensions || allowedExtensions.length === 0) {
        setFieldError('Please select at least one allowed file extension.');
        return;
      }
      const size = Number(maxFileSizeMB);
      if (isNaN(size) || size <= 0) {
        setFieldError('Maximum file size must be a positive number in MB.');
        return;
      }
      fieldOptions = {
        allowedExtensions: allowedExtensions.map((e) => e.toLowerCase()),
        maxFileSizeMB: size,
        icon: customIcon !== 'auto' ? customIcon : undefined,
      };
    } else if (CHOICE_TYPES.includes(type)) {
      fieldOptions = options.map((opt) => opt.trim()).filter(Boolean);
      if (fieldOptions.length === 0) {
        setFieldError('Please provide at least one valid option.');
        return;
      }
    } else if (customIcon !== 'auto') {
      fieldOptions = { icon: customIcon };
    }

    const payload = {
      label: label.trim(),
      type,
      placeholder: placeholder.trim() || null,
      required,
      sortOrder: editingFieldId ? Number(sortOrder) || 0 : fields.length,
      options: fieldOptions,
    };

    setSubmittingField(true);
    try {
      if (editingFieldId) {
        const res = await api.put(`/forms/${formId}/fields/${editingFieldId}`, payload);
        setFields((prev) =>
          prev
            .map((f) => (f.id === editingFieldId ? res.data.data : f))
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
        toast.success('Field updated.');
      } else {
        const res = await api.post(`/forms/${formId}/fields`, payload);
        setFields((prev) =>
          [...prev, res.data.data].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
        toast.success('Field added to form.');
      }
      resetFieldEditor();
    } catch (err) {
      setFieldError(err.response?.data?.message || 'Failed to save field.');
    } finally {
      setSubmittingField(false);
    }
  };

  // Delete Field
  const confirmDeleteField = async () => {
    if (!fieldToDelete) return;

    try {
      await api.delete(`/forms/${formId}/fields/${fieldToDelete.id}`);
      setFields((prev) => prev.filter((f) => f.id !== fieldToDelete.id));
      if (editingFieldId === fieldToDelete.id) {
        resetFieldEditor();
      }
      setFieldToDelete(null);
      toast.success('Field removed from form.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete field.');
    }
  };

  const focusAddField = () => {
    resetFieldEditor();
    labelInputRef.current?.focus({ preventScroll: true });
    if (window.innerWidth < 1024) {
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  const LiveLabelIcon = getFieldIconComponent({
    label,
    type,
    options: { icon: customIcon },
  });

  if (loading) {
    return (
      <WorkspaceShell activeFormId={formId}>
        <div className="min-h-[65vh] flex flex-col justify-center items-center px-4">
          <div className="h-12 w-12 rounded-2xl bg-white border border-[#E3E7F0] shadow-card flex items-center justify-center mb-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#635BDB]" />
          </div>
          <p className="text-[#172033] text-sm font-semibold">Loading Form Studio...</p>
          <p className="text-[#68738A] text-xs mt-1">Preparing your field workspace</p>
        </div>
      </WorkspaceShell>
    );
  }

  if (error && !form) {
    return (
      <WorkspaceShell>
        <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#E3E7F0] p-8 text-center shadow-card space-y-4">
          <p className="text-base font-bold text-[#172033]">Unable to Load Form</p>
          <p className="text-xs text-rose-600">{error}</p>
          <Link to="/dashboard">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell
      activeFormId={formId}
      activeFormTitle={form?.title}
      headerActions={
        <div className="hidden md:flex items-center gap-2">
          <Link to={`/forms/${formId}/responses`}>
            <Button variant="outline" size="sm" className="h-9 text-xs font-semibold">
              <BarChart3 className="h-3.5 w-3.5 mr-1.5 text-[#20B8C5]" />
              Responses
            </Button>
          </Link>
          <Button
            size="sm"
            variant={form?.status === 'published' ? 'success' : 'default'}
            onClick={handlePublishForm}
            disabled={publishing || fields.length === 0}
            className="h-9 text-xs font-semibold"
          >
            {publishing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Publishing...
              </>
            ) : form?.status === 'published' ? (
              <>
                <Rocket className="h-3.5 w-3.5 mr-1.5" />
                Republish
              </>
            ) : (
              <>
                <Rocket className="h-3.5 w-3.5 mr-1.5" />
                Publish Form
              </>
            )}
          </Button>
        </div>
      }
    >
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* TOP STUDIO HEADER CARD */}
        <div className="rounded-2xl overflow-hidden shadow-card border border-[#E3E7F0] bg-white">
          <div className="relative overflow-hidden bg-[#14213D] px-6 py-5 sm:px-8 sm:py-6 text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full blur-3xl opacity-35"
              style={{ background: 'radial-gradient(circle, #635BDB 0%, transparent 70%)' }}
            />
            <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex items-start gap-4 flex-1 min-w-0">
                <div className="h-11 w-11 rounded-xl bg-white/10 border border-white/15 text-[#20B8C5] flex items-center justify-center shrink-0 mt-0.5">
                  <SquarePen className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center flex-wrap gap-2.5">
                    <h1
                      title={form?.title || 'Form Builder'}
                      className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug line-clamp-2 max-w-2xl"
                    >
                      {form?.title || 'Form Builder'}
                    </h1>
                    {form?.status === 'published' ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Published
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30 shrink-0">
                        Draft
                      </span>
                    )}
                  </div>
                  <p
                    title={form?.description || undefined}
                    className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed max-w-2xl"
                  >
                    {form?.description ||
                      'Create powerful forms with our easy-to-use interactive field studio'}
                  </p>
                </div>
              </div>

              {/* Hero Action Buttons */}
              <div className="flex items-center flex-wrap gap-2 shrink-0">
                <Link to={`/forms/${formId}/preview`}>
                  <Button type="button" variant="secondary" size="sm" className="h-9 text-xs">
                    <Eye className="h-3.5 w-3.5 text-[#635BDB]" />
                    <span>Preview Form</span>
                  </Button>
                </Link>

                <Link to={`/forms/${formId}/preview`}>
                  <button
                    type="button"
                    className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Palette className="h-3.5 w-3.5 text-[#20B8C5]" />
                    <span>Theme Settings</span>
                  </button>
                </Link>

                <Link to={`/forms/${formId}/edit`}>
                  <button
                    type="button"
                    className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Edit className="h-3.5 w-3.5 text-slate-200" />
                    <span>Edit Info</span>
                  </button>
                </Link>

                <Link to={`/forms/${formId}/responses`} className="md:hidden">
                  <button
                    type="button"
                    className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-[#20B8C5]" />
                    <span>Responses</span>
                  </button>
                </Link>

                <Button
                  type="button"
                  size="sm"
                  onClick={handlePublishForm}
                  disabled={publishing || fields.length === 0}
                  variant={form?.status === 'published' ? 'success' : 'default'}
                  className="md:hidden h-9 text-xs"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  <span>{form?.status === 'published' ? 'Republish' : 'Publish Form'}</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Published Public Share Strip */}
          {form?.status === 'published' && form?.slug && (
            <div className="px-6 sm:px-8 py-3 bg-[#E7F8FA]/80 border-t border-[#B9ECEF] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#117A84] shrink-0">
                  Live Link
                </span>
                <div
                  title={`${window.location.origin}/public/forms/${form.slug}`}
                  className="bg-white border border-[#B9ECEF] rounded-xl px-3 py-2 text-xs font-mono text-[#172033] truncate select-all flex-1 min-w-0"
                >
                  {`${window.location.origin}/public/forms/${form.slug}`}
                </div>
              </div>
              <div className="flex items-center flex-wrap gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyPublicLink}
                  className="bg-white text-[#117A84] border-[#B9ECEF] hover:bg-[#E7F8FA] text-xs h-9 px-4 rounded-xl"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1.5" />
                      Copy Link
                    </>
                  )}
                </Button>
                <a
                  href={`/public/forms/${form.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="sm" variant="cyan" className="text-xs h-9 px-4 rounded-xl">
                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                    View Live
                  </Button>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Publish Alerts */}
        {publishSuccess && (
          <div className="p-4 bg-[#ECFDF5] border border-[#16A36A]/30 text-[#14532D] rounded-2xl text-xs sm:text-sm flex items-center justify-between shadow-sm">
            <div className="flex items-center space-x-2">
              <Check className="h-4 w-4 text-[#16A36A] shrink-0" />
              <span className="font-semibold">{publishSuccess}</span>
            </div>
            <button
              onClick={() => setPublishSuccess('')}
              className="text-xs font-bold text-[#16A36A] hover:underline ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {publishError && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs sm:text-sm flex items-center justify-between shadow-sm">
            <span className="font-medium">⚠️ {publishError}</span>
            <button
              onClick={() => setPublishError('')}
              className="text-xs font-bold text-rose-600 hover:underline ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 3-ZONE STUDIO WORKSPACE: LEFT TOOLBOX + CENTRAL CANVAS + RIGHT PROPERTIES */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ZONE 1: LEFT TOOLBOX — CATEGORIZED FIELD PALETTE */}
          <aside
            aria-label="Field Toolbox"
            className="lg:col-span-4 xl:col-span-3 xl:sticky xl:top-20"
          >
            <div className="rounded-2xl border border-[#E3E7F0] bg-[#FAFBFD] shadow-card flex flex-col overflow-hidden xl:max-h-[calc(100dvh-6.25rem)]">
              <div className="px-4 py-3.5 border-b border-[#E3E7F0] bg-white flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-[#EEEAFE] text-[#635BDB] border border-[#DDD5FA] flex items-center justify-center shrink-0">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#172033] leading-tight">
                      Field Toolbox
                    </h2>
                    <p className="text-[11px] text-[#68738A] truncate">
                      Pick an input component
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-auto min-h-0 overflow-y-auto cf-scrollbar p-3.5 space-y-4">
                {FIELD_CATEGORIES.map((categoryName) => {
                  const categoryFields = SUPPORTED_FIELD_TYPES.filter(
                    (item) => item.category === categoryName
                  );
                  return (
                    <div key={categoryName} className="space-y-2">
                      <p className="px-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#68738A]">
                        {categoryName}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
                        {categoryFields.map((t) => {
                          const Icon = t.icon;
                          const isSelected = type === t.value;
                          return (
                            <button
                              key={t.value}
                              type="button"
                              onClick={() => {
                                setType(t.value);
                                if (!editingFieldId) {
                                  setTimeout(() => labelInputRef.current?.focus({ preventScroll: true }), 50);
                                }
                              }}
                              title={`${t.label} — ${t.desc}`}
                              className={`p-2 rounded-xl border text-left transition-all duration-150 flex items-center gap-2.5 cursor-pointer min-w-0 ${
                                isSelected
                                  ? 'border-[#635BDB] bg-[#EEEAFE] text-[#172033] shadow-xs ring-1 ring-[#635BDB]/70'
                                  : 'border-[#E3E7F0] bg-white text-[#172033] hover:bg-[#F5F6FA] hover:border-[#635BDB]/45'
                              }`}
                            >
                              <div
                                className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                                  isSelected
                                    ? 'bg-[#635BDB] text-white shadow-2xs'
                                    : 'bg-[#EEEAFE] text-[#635BDB]'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <span className="text-xs font-bold leading-tight block text-[#172033] truncate">
                                  {t.label}
                                </span>
                                <span className="text-[10px] text-[#68738A] leading-tight mt-0.5 block truncate">
                                  {t.desc}
                                </span>
                              </div>
                              {isSelected && (
                                <span className="h-2 w-2 rounded-full bg-[#20B8C5] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* ZONE 2: CENTRAL EDITING CANVAS — CONFIGURED FIELDS PAPER SHEET */}
          <section
            aria-label="Form Canvas"
            className="lg:col-span-8 xl:col-span-5"
          >
            <div className="rounded-2xl border border-[#E3E7F0] bg-white shadow-card flex flex-col overflow-hidden xl:max-h-[calc(100dvh-6.25rem)]">
              {/* Sticky Canvas Header */}
              <div className="px-4 py-3.5 sm:px-5 border-b border-[#E3E7F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-[#E7F8FA] text-[#117A84] flex items-center justify-center border border-[#B9ECEF] shrink-0">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-[#172033] leading-tight">
                      Configured Fields ({fields.length})
                    </h2>
                    <p className="text-[11px] text-[#68738A]">
                      Select any card to inspect or drag to reorder
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  {reordering ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#EEEAFE] text-[#4B42B8] border border-[#DDD5FA]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Saving order...
                    </span>
                  ) : fields.length > 1 ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#F5F6FA] text-[#68738A] border border-[#E3E7F0]">
                      <GripVertical className="h-3 w-3 text-[#635BDB]" />
                      Drag / arrows
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Dot-Grid Canvas Scroll Area */}
              <div
                className="flex-auto min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain cf-scrollbar p-4 sm:p-5 space-y-3.5"
                style={{
                  backgroundColor: '#F5F6FA',
                  backgroundImage: 'radial-gradient(#D5DCE9 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                {fields.length === 0 ? (
                  <div className="border-2 border-dashed border-[#DDD5FA] bg-white rounded-2xl p-8 sm:p-10 text-center space-y-3 shadow-xs">
                    <div className="w-12 h-12 bg-[#EEEAFE] text-[#635BDB] rounded-2xl flex items-center justify-center mx-auto border border-[#DDD5FA]">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <h3 className="font-bold text-[#172033] text-base">
                      No Fields Added Yet
                    </h3>
                    <p className="text-xs text-[#68738A] max-w-xs mx-auto leading-relaxed">
                      Pick a field type from the <strong>Toolbox</strong> on the left and configure its label on the right.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={focusAddField}
                      className="mt-2 h-9 px-4 rounded-xl text-xs font-semibold"
                    >
                      <Plus className="h-4 w-4 mr-1.5" />
                      Create First Field
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {fields.map((field, idx) => {
                      const isCurrentEditing = editingFieldId === field.id;
                      const isDragging = draggedIndex === idx;
                      const isDragTarget = dragOverIndex === idx && draggedIndex !== idx;
                      const FieldIconComp = getFieldIconComponent(field);
                      const typeMeta =
                        SUPPORTED_FIELD_TYPES.find((t) => t.value === field.type) || {};
                      const canReorder = fields.length > 1;

                      return (
                        <div
                          key={field.id}
                          draggable={canReorder}
                          onDragStart={() => canReorder && handleDragStart(idx)}
                          onDragOver={(e) => canReorder && handleDragOver(e, idx)}
                          onDrop={() => canReorder && handleDrop(idx)}
                          onDragEnd={handleDragEnd}
                          className={`group relative rounded-2xl border bg-white transition-all duration-150 ${
                            isCurrentEditing
                              ? 'border-[#635BDB] ring-2 ring-[#635BDB]/20 shadow-md'
                              : isDragTarget
                              ? 'border-[#20B8C5] border-dashed ring-2 ring-[#20B8C5]/25 bg-[#E7F8FA]/40'
                              : 'border-[#E3E7F0] hover:border-[#635BDB]/50 shadow-2xs hover:shadow-card-hover'
                          } ${isDragging ? 'opacity-50 scale-[0.99]' : ''}`}
                        >
                          {/* Left Accent Bar */}
                          <div
                            className={`absolute inset-y-0 left-0 w-1 rounded-l-2xl transition-colors ${
                              isCurrentEditing
                                ? 'bg-[#635BDB]'
                                : 'bg-[#635BDB]/35 group-hover:bg-[#635BDB]'
                            }`}
                          />

                          <div className="p-3.5 sm:p-4 pl-4 sm:pl-5 space-y-2.5">
                            {/* Top Summary Row */}
                            <div className="flex flex-wrap items-start justify-between gap-x-2.5 gap-y-2">
                              <div className="flex items-start gap-2 flex-1 min-w-[175px]">
                                {canReorder && (
                                  <Tooltip content="Drag card to reorder" side="right">
                                    <span
                                      className="mt-1.5 h-6 w-5 inline-flex items-center justify-center rounded-md text-[#68738A] hover:text-[#635BDB] hover:bg-[#EEEAFE] cursor-grab active:cursor-grabbing transition-colors shrink-0"
                                      title="Drag card to reorder"
                                      aria-label="Drag card to reorder"
                                    >
                                      <GripVertical className="h-3.5 w-3.5" />
                                    </span>
                                  </Tooltip>
                                )}

                                <div className="h-8 w-8 rounded-lg bg-[#EEEAFE] text-[#635BDB] border border-[#DDD5FA] flex items-center justify-center shrink-0 mt-0.5">
                                  {FieldIconComp ? (
                                    <FieldIconComp className="w-3.5 h-3.5" />
                                  ) : (
                                    <Type className="w-3.5 h-3.5" />
                                  )}
                                </div>

                                <div className="flex-1 min-w-0 space-y-1">
                                  <h3
                                    title={field.label}
                                    className="text-sm font-bold text-[#172033] leading-snug line-clamp-2 [overflow-wrap:break-word]"
                                  >
                                    {field.label}
                                  </h3>

                                  <div className="flex items-center flex-wrap gap-1.5">
                                    <span className="text-[10px] font-mono font-bold bg-[#EEEAFE] text-[#4B42B8] px-1.5 py-0.5 rounded shrink-0">
                                      #{idx + 1}
                                    </span>
                                    <span className="text-[11px] text-[#68738A] font-medium">
                                      {typeMeta.label || field.type}
                                    </span>
                                    {field.required && (
                                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E7F8FA] text-[#117A84] border border-[#B9ECEF] shrink-0">
                                        Required
                                      </span>
                                    )}
                                    {isCurrentEditing && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#635BDB] text-white shrink-0">
                                        Editing
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Action Controls */}
                              <div className="flex items-center gap-1 shrink-0 ml-auto pt-0.5">
                                {canReorder && (
                                  <div className="h-7 inline-flex items-center border border-[#E3E7F0] rounded-lg bg-[#F5F6FA] p-0.5">
                                    <Tooltip
                                      content={idx === 0 ? 'First field' : 'Move field up'}
                                      side={idx === 0 ? 'bottom' : 'top'}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => moveFieldByStep(idx, -1)}
                                        disabled={idx === 0 || reordering}
                                        title="Move field up"
                                        aria-label="Move field up"
                                        className="h-6 w-6 inline-flex items-center justify-center text-[#68738A] hover:text-[#635BDB] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed rounded hover:bg-white transition-colors"
                                      >
                                        <ChevronUp className="h-3.5 w-3.5" />
                                      </button>
                                    </Tooltip>
                                    <div className="w-px h-3 bg-[#E3E7F0]" />
                                    <Tooltip
                                      content={idx === fields.length - 1 ? 'Last field' : 'Move field down'}
                                      side={idx === 0 ? 'bottom' : 'top'}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => moveFieldByStep(idx, 1)}
                                        disabled={idx === fields.length - 1 || reordering}
                                        title="Move field down"
                                        aria-label="Move field down"
                                        className="h-6 w-6 inline-flex items-center justify-center text-[#68738A] hover:text-[#635BDB] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed rounded hover:bg-white transition-colors"
                                      >
                                        <ChevronDown className="h-3.5 w-3.5" />
                                      </button>
                                    </Tooltip>
                                  </div>
                                )}

                                <Tooltip content="Edit in Properties">
                                  <button
                                    type="button"
                                    onClick={() => startEditingField(field)}
                                    className="h-7 px-2 rounded-lg border border-[#E3E7F0] bg-white hover:border-[#635BDB] hover:bg-[#EEEAFE]/70 text-[11px] font-semibold text-[#172033] hover:text-[#4B42B8] shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit className="h-3 w-3 text-[#635BDB]" />
                                    <span>Edit</span>
                                  </button>
                                </Tooltip>

                                <Tooltip content="Delete Field">
                                  <button
                                    type="button"
                                    onClick={() => setFieldToDelete(field)}
                                    aria-label={`Delete ${field.label}`}
                                    className="h-7 w-7 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 shadow-2xs transition-all inline-flex items-center justify-center cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </Tooltip>
                              </div>
                            </div>

                            {/* Compact Live Field Preview */}
                            <div className="bg-[#F5F6FA] p-2.5 rounded-xl border border-[#E3E7F0]">
                              {field.type === 'text' && (
                                <Input
                                  disabled
                                  placeholder={field.placeholder || 'Short text answer'}
                                  className="h-8 text-xs bg-white text-[#68738A] cursor-not-allowed rounded-lg border-[#E3E7F0]"
                                />
                              )}

                              {field.type === 'pan' && (
                                <div className="relative">
                                  <Input
                                    disabled
                                    placeholder={field.placeholder || 'e.g. ABCDE1234F'}
                                    className="h-8 text-xs bg-white text-[#68738A] cursor-not-allowed rounded-lg border-[#E3E7F0] font-mono tracking-wider pl-8 uppercase"
                                  />
                                  <CreditCard className="w-3.5 h-3.5 text-[#20B8C5] absolute left-2.5 top-2.5 pointer-events-none" />
                                </div>
                              )}

                              {field.type === 'aadhaar' && (
                                <div className="relative">
                                  <Input
                                    disabled
                                    placeholder={field.placeholder || 'e.g. 2345 6789 0123'}
                                    className="h-8 text-xs bg-white text-[#68738A] cursor-not-allowed rounded-lg border-[#E3E7F0] font-mono tracking-wider pl-8"
                                  />
                                  <Fingerprint className="w-3.5 h-3.5 text-[#20B8C5] absolute left-2.5 top-2.5 pointer-events-none" />
                                </div>
                              )}

                              {field.type === 'email' && (
                                <Input
                                  disabled
                                  placeholder={field.placeholder || 'name@example.com'}
                                  className="h-8 text-xs bg-white text-[#68738A] cursor-not-allowed rounded-lg border-[#E3E7F0]"
                                />
                              )}

                              {field.type === 'number' && (
                                <Input
                                  disabled
                                  placeholder={field.placeholder || '0'}
                                  className="h-8 text-xs bg-white text-[#68738A] cursor-not-allowed rounded-lg border-[#E3E7F0]"
                                />
                              )}

                              {field.type === 'date' && (
                                <div className="flex items-center space-x-2 bg-white px-3 py-1.5 rounded-lg border border-[#E3E7F0] text-xs text-[#68738A]">
                                  <CalendarDays className="w-3.5 h-3.5 text-[#635BDB]" />
                                  <span>{field.placeholder || 'YYYY-MM-DD (Date Picker)'}</span>
                                </div>
                              )}

                              {field.type === 'textarea' && (
                                <Textarea
                                  disabled
                                  rows={2}
                                  placeholder={field.placeholder || 'Multi-line paragraph answer...'}
                                  className="min-h-[52px] text-xs bg-white text-[#68738A] cursor-not-allowed rounded-lg border-[#E3E7F0]"
                                />
                              )}

                              {field.type === 'select' && (
                                <Select
                                  disabled
                                  className="h-8 text-xs bg-white text-[#68738A] cursor-not-allowed rounded-lg border-[#E3E7F0]"
                                >
                                  <option>-- Select an option ({(field.options || []).length} choices) --</option>
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => (
                                      <option key={i}>{opt}</option>
                                    ))}
                                </Select>
                              )}

                              {field.type === 'radio' && (
                                <div className="flex flex-wrap gap-1.5">
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => (
                                      <div
                                        key={i}
                                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg border border-[#E3E7F0] bg-white text-[11px] text-[#172033] max-w-full"
                                      >
                                        <span className="h-3 w-3 rounded-full border border-[#635BDB] flex items-center justify-center shrink-0">
                                          {i === 0 && (
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#635BDB]" />
                                          )}
                                        </span>
                                        <span className="break-words min-w-0">{opt}</span>
                                      </div>
                                    ))}
                                </div>
                              )}

                              {field.type === 'checkbox' && (
                                <div className="flex flex-wrap gap-1.5">
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => (
                                      <div
                                        key={i}
                                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg border border-[#E3E7F0] bg-white text-[11px] text-[#172033] max-w-full"
                                      >
                                        <span className="h-3 w-3 rounded border border-[#635BDB] flex items-center justify-center shrink-0">
                                          {i === 0 && (
                                            <Check className="h-2.5 w-2.5 text-[#635BDB]" />
                                          )}
                                        </span>
                                        <span className="break-words min-w-0">{opt}</span>
                                      </div>
                                    ))}
                                </div>
                              )}

                              {field.type === 'file' && (
                                <div className="border border-dashed border-[#DDD5FA] rounded-lg p-2 flex flex-wrap items-center justify-between gap-2 bg-white text-[11px]">
                                  <div className="flex items-center gap-1.5 text-[#172033] font-medium min-w-0">
                                    <Upload className="h-3.5 w-3.5 text-[#635BDB] shrink-0" />
                                    <span className="break-words">
                                      Allowed:{' '}
                                      {(field.options?.allowedExtensions || ['PDF', 'JPG', 'PNG'])
                                        .join(', ')
                                        .toUpperCase()}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-bold text-[#635BDB] shrink-0">
                                    Max {field.options?.maxFileSizeMB || 5} MB
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {fields.length > 0 && (
                  <button
                    type="button"
                    onClick={focusAddField}
                    className="w-full rounded-2xl border-2 border-dashed border-[#DDD5FA] hover:border-[#635BDB] bg-white/85 hover:bg-[#EEEAFE]/75 p-4 text-center transition-all group cursor-pointer"
                  >
                    <div className="h-8 w-8 rounded-full bg-[#635BDB] text-white flex items-center justify-center mx-auto mb-1.5 shadow-sm group-hover:scale-105 transition-transform">
                      <Plus className="h-4 w-4" />
                    </div>
                    <p className="text-xs font-bold text-[#172033]">Add Another Field</p>
                    <p className="text-[11px] text-[#68738A] mt-0.5">
                      Select from Toolbox or edit properties on the right
                    </p>
                  </button>
                )}

                <div className="rounded-xl bg-[#EEEAFE]/90 border border-[#DDD5FA] px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-[#172033]">
                  <Lightbulb className="h-4 w-4 text-[#635BDB] shrink-0" />
                  <span>
                    <strong>Pro Tip:</strong> Drag field cards or use the arrow buttons to reorder questions.
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* ZONE 3: RIGHT PROPERTIES PANEL — INSPECTOR & SAVE CTA */}
          <aside
            aria-label="Field Properties Panel"
            className="lg:col-span-12 xl:col-span-4 xl:sticky xl:top-20"
          >
            <div className="rounded-2xl border border-[#E3E7F0] bg-white shadow-card flex flex-col overflow-hidden xl:max-h-[calc(100dvh-6.25rem)]">
              {/* Fixed Inspector Header */}
              <div className="px-4 py-3.5 sm:px-5 border-b border-[#E3E7F0] flex items-center justify-between gap-2 bg-[#F5F6FA] shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-[#14213D] text-[#20B8C5] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-[#172033] leading-tight">
                      {editingFieldId ? 'Edit Field' : 'Field Properties'}
                    </h2>
                    <p className="text-[11px] text-[#68738A] truncate">
                      {editingFieldId
                        ? 'Updating selected field settings'
                        : 'Configure label, rules & validation'}
                    </p>
                  </div>
                </div>

                {editingFieldId && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={resetFieldEditor}
                    className="h-8 text-[11px] px-3 rounded-lg font-semibold shrink-0"
                  >
                    Cancel Edit
                  </Button>
                )}
              </div>

              {/* Scrollable Inspector Body */}
              <form onSubmit={handleSaveField} className="flex-auto min-h-0 flex flex-col">
                <div
                  ref={leftPanelBodyRef}
                  className="flex-auto min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain cf-scrollbar p-4 sm:p-5 space-y-4"
                >
                  {fieldError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl flex items-start space-x-2">
                      <span>⚠️</span>
                      <span>{fieldError}</span>
                    </div>
                  )}

                  {/* Active Input Type Pill */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#EEEAFE]/75 border border-[#DDD5FA]">
                    <span className="text-[11px] font-semibold text-[#4B42B8]">
                      Selected Type
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#635BDB] text-white">
                      {SUPPORTED_FIELD_TYPES.find((t) => t.value === type)?.label}
                    </span>
                  </div>

                  {/* Section 1: Label & Icon */}
                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="field-label"
                        className="text-xs font-bold text-[#172033] flex items-center justify-between"
                      >
                        <span>
                          Field Label <span className="text-rose-500">*</span>
                        </span>
                      </Label>
                      <div className="relative">
                        <Input
                          ref={labelInputRef}
                          id="field-label"
                          type="text"
                          maxLength={100}
                          value={label}
                          onChange={(e) => setLabel(e.target.value)}
                          placeholder="e.g. Full Name"
                          required
                          className="h-10 pr-14 text-sm bg-[#F5F6FA]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#68738A] pointer-events-none">
                          {label.length}/100
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="field-icon-select"
                          className="text-xs font-bold text-[#172033] flex items-center gap-2"
                        >
                          <span>Field Icon</span>
                          {LiveLabelIcon && (
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#EEEAFE] text-[#635BDB] border border-[#DDD5FA]">
                              <LiveLabelIcon className="w-3 h-3" />
                            </span>
                          )}
                        </Label>
                        <button
                          type="button"
                          onClick={() => setCustomIcon('auto')}
                          className="text-[11px] font-semibold text-[#635BDB] hover:underline cursor-pointer"
                        >
                          Auto-suggest
                        </button>
                      </div>

                      <Select
                        id="field-icon-select"
                        value={customIcon}
                        onChange={(e) => setCustomIcon(e.target.value)}
                        className="h-10 text-xs bg-[#F5F6FA]"
                      >
                        {AVAILABLE_FIELD_ICONS.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  {/* Section 2: Type-Specific Rules (Choice Options / File Upload) */}
                  {CHOICE_TYPES.includes(type) && (
                    <div className="space-y-2.5 bg-[#F5F6FA] p-3.5 rounded-xl border border-[#E3E7F0]">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-[#172033]">
                          Options List <span className="text-rose-500">*</span>
                        </Label>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={addOption}
                          className="h-7 text-[11px] px-2.5 rounded-lg font-semibold"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Add
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {options.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center space-x-2">
                            <span className="text-xs font-mono font-semibold text-[#635BDB] w-5 text-center">
                              {optIdx + 1}.
                            </span>
                            <Input
                              type="text"
                              value={opt}
                              onChange={(e) => handleOptionChange(optIdx, e.target.value)}
                              placeholder={`Option ${optIdx + 1}`}
                              className="h-8 rounded-lg text-xs bg-white"
                            />
                            {options.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeOption(optIdx)}
                                className="h-8 w-8 shrink-0 inline-flex items-center justify-center text-[#68738A] hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                                title="Remove Option"
                                aria-label="Remove Option"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {type === 'file' && (
                    <div className="space-y-3 bg-[#EEEAFE]/55 p-3.5 rounded-xl border border-[#DDD5FA]">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs font-bold text-[#172033]">
                          Allowed Extensions <span className="text-rose-500">*</span>
                        </Label>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={selectImagesOnly}
                            className="text-[11px] font-semibold text-[#635BDB] px-2 py-0.5 rounded-lg hover:bg-white transition cursor-pointer"
                          >
                            Images Only
                          </button>
                          <span className="text-[#DDD5FA]">•</span>
                          <button
                            type="button"
                            onClick={selectAllExtensions}
                            className="text-[11px] font-semibold text-[#68738A] hover:text-[#172033] px-2 py-0.5 rounded-lg hover:bg-white transition cursor-pointer"
                          >
                            All
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        {AVAILABLE_EXTENSIONS.map((ext) => {
                          const isSelected = allowedExtensions.includes(ext);
                          return (
                            <button
                              key={ext}
                              type="button"
                              onClick={() => toggleExtension(ext)}
                              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-bold border transition text-center cursor-pointer ${
                                isSelected
                                  ? 'bg-[#635BDB] text-white border-[#635BDB] shadow-xs'
                                  : 'bg-white text-[#172033] border-[#E3E7F0] hover:bg-[#F5F6FA]'
                              }`}
                            >
                              {isSelected ? '✓ ' : ''}.{ext.toLowerCase()}
                            </button>
                          );
                        })}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <Label className="text-xs font-bold text-[#172033]">
                            Max File Size (MB)
                          </Label>
                          <span className="text-xs font-bold text-[#635BDB]">
                            {maxFileSizeMB} MB
                          </span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          {PRESET_FILE_SIZES.map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setMaxFileSizeMB(sz)}
                              className={`flex-1 py-1.5 text-xs rounded-lg border font-semibold transition cursor-pointer ${
                                Number(maxFileSizeMB) === sz
                                  ? 'bg-[#635BDB] text-white border-[#635BDB]'
                                  : 'bg-white text-[#172033] border-[#E3E7F0] hover:bg-[#F5F6FA]'
                              }`}
                            >
                              {sz} MB
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Section 3: Required Toggle + Collapsible Advanced Options */}
                  <div className="space-y-3 pt-1">
                    <label
                      htmlFor="required-toggle"
                      className="flex items-center justify-between p-3 rounded-xl border border-[#E3E7F0] bg-[#F5F6FA] hover:border-[#635BDB]/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Checkbox
                          id="required-toggle"
                          checked={required}
                          onChange={(e) => setRequired(e.target.checked)}
                        />
                        <div>
                          <span className="text-xs font-bold text-[#172033] block">
                            Mandatory / Required Field
                          </span>
                          <span className="text-[11px] text-[#68738A]">
                            Respondents must fill before submitting
                          </span>
                        </div>
                      </div>
                      {required && (
                        <Badge className="text-[10px] py-0 px-2">Required</Badge>
                      )}
                    </label>

                    <div className="rounded-xl border border-[#E3E7F0] bg-[#F5F6FA]/70 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setAdvancedOpen(!advancedOpen)}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-[#172033] hover:bg-[#EEEAFE]/50 transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <SlidersHorizontal className="h-3.5 w-3.5 text-[#635BDB]" />
                          <span>Advanced Options</span>
                          {placeholder && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EEEAFE] text-[#4B42B8]">
                              Configured
                            </span>
                          )}
                        </span>
                        {advancedOpen ? (
                          <ChevronUp className="h-4 w-4 text-[#68738A]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#68738A]" />
                        )}
                      </button>

                      {advancedOpen && (
                        <div className="p-3.5 pt-2 border-t border-[#E3E7F0] space-y-3 bg-white">
                          {!CHOICE_TYPES.includes(type) && type !== 'file' && (
                            <div className="space-y-1.5">
                              <Label
                                htmlFor="field-placeholder"
                                className="text-xs font-semibold text-[#172033]"
                              >
                                {type === 'date'
                                  ? 'Help Text / Description (Optional)'
                                  : 'Placeholder Text (Optional)'}
                              </Label>
                              <Input
                                id="field-placeholder"
                                type="text"
                                value={placeholder}
                                onChange={(e) => setPlaceholder(e.target.value)}
                                placeholder={
                                  type === 'date'
                                    ? 'e.g. Choose your date of birth'
                                    : type === 'pan'
                                    ? 'e.g. ABCDE1234F'
                                    : type === 'aadhaar'
                                    ? 'e.g. 2345 6789 0123'
                                    : 'e.g. Enter your response...'
                                }
                                className="h-9 text-xs bg-[#F5F6FA]"
                              />
                            </div>
                          )}

                          {editingFieldId && (
                            <div className="space-y-1.5">
                              <Label
                                htmlFor="field-sort-order"
                                className="text-xs font-semibold text-[#172033]"
                              >
                                Display Position
                              </Label>
                              <Input
                                id="field-sort-order"
                                type="number"
                                min={0}
                                value={sortOrder}
                                onChange={(e) => setSortOrder(e.target.value)}
                                className="h-9 text-xs bg-[#F5F6FA]"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sticky Bottom Primary CTA */}
                <div className="p-4 border-t border-[#E3E7F0] bg-[#F5F6FA]/90 shrink-0">
                  <Button
                    type="submit"
                    disabled={submittingField}
                    className="w-full h-11 rounded-xl font-bold text-sm"
                  >
                    {submittingField ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving Field...
                      </>
                    ) : editingFieldId ? (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Update Field
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Field to Form
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </aside>
        </div>

        {/* Delete Field Confirmation Dialog */}
        <Dialog open={Boolean(fieldToDelete)} onOpenChange={(open) => !open && setFieldToDelete(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-rose-600 flex items-center">
                <Trash2 className="h-5 w-5 mr-2" />
                Delete Field
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to remove{' '}
                <strong className="text-[#172033] font-semibold">
                  "{fieldToDelete?.label}"
                </strong>{' '}
                from this form?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-4 gap-2">
              <Button
                variant="outline"
                onClick={() => setFieldToDelete(null)}
                className="h-10 px-4 rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={confirmDeleteField}
                className="h-10 px-4 rounded-xl text-xs font-semibold"
              >
                Delete Field
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </WorkspaceShell>
  );
};

export default FormBuilder;
