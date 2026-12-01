import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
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
  { value: 'text', label: 'Single-line Text', icon: Type, desc: 'Short text' },
  { value: 'email', label: 'Email Address', icon: Mail, desc: 'name@mail.com' },
  { value: 'number', label: 'Number', icon: Hash, desc: 'Numeric values' },
  { value: 'textarea', label: 'Paragraph', icon: AlignLeft, desc: 'Long answers' },
  { value: 'date', label: 'Date', icon: Calendar, desc: 'Date picker' },
  { value: 'select', label: 'Dropdown Select', icon: ListFilter, desc: 'Single select' },
  { value: 'radio', label: 'Multiple Choice', icon: Radio, desc: 'One choice' },
  { value: 'checkbox', label: 'Checkboxes', icon: CheckSquare, desc: 'Multi-select' },
  { value: 'file', label: 'File Upload', icon: FileUp, desc: 'Docs & images' },
  { value: 'pan', label: 'PAN Card', icon: CreditCard, desc: 'ABCDE1234F' },
  { value: 'aadhaar', label: 'Aadhaar UID', icon: Fingerprint, desc: '12-digit UID' },
];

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
      setPublishSuccess(response.data.message || 'Form published successfully!');
    } catch (err) {
      setPublishError(err.response?.data?.message || 'Failed to publish form. Please try again.');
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
      } else {
        const res = await api.post(`/forms/${formId}/fields`, payload);
        setFields((prev) =>
          [...prev, res.data.data].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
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
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete field.');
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
          <div className="h-12 w-12 rounded-2xl bg-white border border-[#E3DCFF] shadow-card flex items-center justify-center mb-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#5428D8]" />
          </div>
          <p className="text-[#19164B] text-sm font-semibold">Loading Form Studio...</p>
          <p className="text-[#5E5B85] text-xs mt-1">Preparing your field workspace</p>
        </div>
      </WorkspaceShell>
    );
  }

  if (error && !form) {
    return (
      <WorkspaceShell>
        <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#E3DCFF] p-8 text-center shadow-card space-y-4">
          <p className="text-base font-bold text-[#19164B]">Unable to Load Form</p>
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
              <BarChart3 className="h-3.5 w-3.5 mr-1.5 text-[#5428D8]" />
              Responses
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={handlePublishForm}
            disabled={publishing || fields.length === 0}
            className={`h-9 text-xs font-semibold ${
              form?.status === 'published'
                ? 'bg-[#16A36A] hover:bg-[#128A59] text-white'
                : 'bg-[#5428D8] hover:bg-[#461EC0] text-white'
            }`}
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
        {/* TOP HERO HEADER BANNER (Matching Reference Image) */}
        <div className="rounded-2xl overflow-hidden shadow-brand border border-[#5428D8]/20 bg-white">
          <div
            className="relative px-6 py-5 sm:px-8 sm:py-6 text-white overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #5428D8 0%, #4450E2 58%, #3978E8 100%)',
            }}
          >
            {/* Subtle Decorative Wave & Glow */}
            <div className="absolute -right-10 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="absolute left-1/3 -bottom-20 w-72 h-40 rounded-full bg-[#21145C]/25 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex items-start gap-4 flex-1 min-w-0">
                <div className="h-12 w-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <SquarePen className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center flex-wrap gap-2.5">
                    <h1
                      title={form?.title || 'Form Builder'}
                      className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug line-clamp-2 max-w-2xl"
                    >
                      {form?.title || 'Form Builder'}
                    </h1>
                    {form?.status === 'published' ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#16A36A] text-white shadow-xs shrink-0">
                        <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                        Published
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/25 backdrop-blur-sm shrink-0">
                        Draft
                      </span>
                    )}
                  </div>
                  <p
                    title={form?.description || undefined}
                    className="text-xs sm:text-sm text-indigo-100/90 line-clamp-2 leading-relaxed max-w-2xl"
                  >
                    {form?.description ||
                      'Create powerful forms with our easy-to-use interactive field studio'}
                  </p>
                </div>
              </div>

              {/* Hero Action Buttons */}
              <div className="flex items-center flex-wrap gap-2.5 shrink-0">
                <Link to={`/forms/${formId}/preview`}>
                  <button
                    type="button"
                    className="h-10 px-4 rounded-xl bg-white text-[#19164B] hover:bg-[#F1EEFF] font-semibold text-xs shadow-sm transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="h-4 w-4 text-[#5428D8]" />
                    <span>Preview Form</span>
                  </button>
                </Link>

                <Link to={`/forms/${formId}/preview`}>
                  <button
                    type="button"
                    className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md font-semibold text-xs transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Palette className="h-4 w-4" />
                    <span>Theme Settings</span>
                  </button>
                </Link>

                <Link to={`/forms/${formId}/edit`}>
                  <button
                    type="button"
                    className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-xs transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Edit className="h-4 w-4" />
                    <span>Edit Info</span>
                  </button>
                </Link>

                <Link to={`/forms/${formId}/responses`} className="md:hidden">
                  <button
                    type="button"
                    className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-xs transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <BarChart3 className="h-4 w-4" />
                    <span>Responses</span>
                  </button>
                </Link>

                <button
                  type="button"
                  onClick={handlePublishForm}
                  disabled={publishing || fields.length === 0}
                  className={`md:hidden h-10 px-4 rounded-xl font-semibold text-xs transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                    form?.status === 'published'
                      ? 'bg-[#16A36A] text-white'
                      : 'bg-[#21145C] text-white border border-white/20'
                  }`}
                >
                  <Rocket className="h-4 w-4" />
                  <span>{form?.status === 'published' ? 'Republish' : 'Publish Form'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Published Public Share Strip */}
          {form?.status === 'published' && form?.slug && (
            <div className="px-6 sm:px-8 py-3 bg-[#ECFDF5] border-t border-[#16A36A]/20 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A36A] shrink-0">
                  Live Link
                </span>
                <div
                  title={`${window.location.origin}/public/forms/${form.slug}`}
                  className="bg-white border border-[#16A36A]/25 rounded-xl px-3 py-2 text-xs font-mono text-[#19164B] truncate select-all flex-1 min-w-0"
                >
                  {`${window.location.origin}/public/forms/${form.slug}`}
                </div>
              </div>
              <div className="flex items-center flex-wrap gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyPublicLink}
                  className="bg-white text-[#16A36A] border-[#16A36A]/30 hover:bg-[#16A36A]/10 text-xs h-9 px-4 rounded-xl"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1.5" />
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
                  <Button size="sm" variant="success" className="text-xs h-9 px-4 rounded-xl">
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

        {/* 2-PANEL STUDIO WORKSPACE WITH INDEPENDENT SCROLLING ON DESKTOP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL – ADD NEW FIELD / EDIT FIELD */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-[#E3DCFF] bg-white shadow-card flex flex-col overflow-hidden lg:max-h-[calc(100dvh-6.25rem)]">
              {/* Fixed Panel Header */}
              <div className="px-5 py-4 sm:px-6 border-b border-[#F1EEFF] flex items-center justify-between gap-3 bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#F1EEFF] text-[#5428D8] flex items-center justify-center border border-[#DDD6FE] shrink-0">
                    <Plus className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-[#19164B] leading-tight">
                      {editingFieldId ? 'Edit Field' : 'Add New Field'}
                    </h2>
                    <p className="text-xs text-[#5E5B85]">
                      {editingFieldId
                        ? 'Update field properties and rules'
                        : 'Choose a field type and configure it'}
                    </p>
                  </div>
                </div>

                {editingFieldId && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={resetFieldEditor}
                    className="h-9 text-xs px-3.5 rounded-xl font-semibold shrink-0"
                  >
                    Cancel Edit
                  </Button>
                )}
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleSaveField} className="flex-auto min-h-0 flex flex-col">
                <div
                  ref={leftPanelBodyRef}
                  className="flex-auto min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain cf-scrollbar p-5 sm:p-6 space-y-5"
                >
                  {fieldError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl flex items-start space-x-2">
                      <span>⚠️</span>
                      <span>{fieldError}</span>
                    </div>
                  )}

                  {/* Section 1: Label & Icon */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="field-label"
                        className="text-xs font-bold text-[#19164B] flex items-center justify-between"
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
                          className="h-10 pr-14 text-sm bg-[#FAF9FF]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#8E8AB0] pointer-events-none">
                          {label.length}/100
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="field-icon-select"
                          className="text-xs font-bold text-[#19164B] flex items-center gap-2"
                        >
                          <span>Field Icon</span>
                          {LiveLabelIcon && (
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#F1EEFF] text-[#5428D8] border border-[#DDD6FE]">
                              <LiveLabelIcon className="w-3 h-3" />
                            </span>
                          )}
                        </Label>
                        <button
                          type="button"
                          onClick={() => setCustomIcon('auto')}
                          className="text-[11px] font-semibold text-[#5428D8] hover:underline cursor-pointer"
                        >
                          Auto-suggest
                        </button>
                      </div>

                      <Select
                        id="field-icon-select"
                        value={customIcon}
                        onChange={(e) => setCustomIcon(e.target.value)}
                        className="h-10 text-xs bg-[#FAF9FF]"
                      >
                        {AVAILABLE_FIELD_ICONS.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  {/* Section 2: Visual Field Input Type Grid */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-[#19164B]">
                        Field Input Type
                      </Label>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F1EEFF] text-[#5428D8]">
                        {SUPPORTED_FIELD_TYPES.find((t) => t.value === type)?.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {SUPPORTED_FIELD_TYPES.map((t) => {
                        const Icon = t.icon;
                        const isSelected = type === t.value;
                        return (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() => setType(t.value)}
                            title={`${t.label} — ${t.desc}`}
                            className={`p-2.5 rounded-xl border text-left transition-all duration-150 flex items-center gap-2.5 cursor-pointer min-w-0 ${
                              isSelected
                                ? 'border-[#5428D8] bg-[#F1EEFF] text-[#19164B] shadow-sm ring-1 ring-[#5428D8]'
                                : 'border-[#E3DCFF] bg-white text-[#19164B] hover:bg-[#FAF9FF] hover:border-[#5428D8]/40'
                            }`}
                          >
                            <div
                              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                                isSelected
                                  ? 'bg-[#5428D8] text-white shadow-xs'
                                  : 'bg-[#F1EEFF] text-[#5428D8]'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-xs font-bold leading-tight block text-[#19164B] truncate">
                                {t.label}
                              </span>
                              <span className="text-[11px] text-[#5E5B85] leading-tight mt-0.5 block truncate">
                                {t.desc}
                              </span>
                            </div>
                            {isSelected && (
                              <span className="h-2 w-2 rounded-full bg-[#5428D8] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 3: Type-Specific Rules (Choice Options / File Upload) */}
                  {CHOICE_TYPES.includes(type) && (
                    <div className="space-y-2.5 bg-[#FAF9FF] p-4 rounded-xl border border-[#E3DCFF]">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-[#19164B]">
                          Options List <span className="text-rose-500">*</span>
                        </Label>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={addOption}
                          className="h-8 text-xs px-3 rounded-lg font-semibold"
                        >
                          <Plus className="h-3.5 w-3.5 mr-1" /> Add Option
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {options.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center space-x-2">
                            <span className="text-xs font-mono font-semibold text-[#5428D8] w-5 text-center">
                              {optIdx + 1}.
                            </span>
                            <Input
                              type="text"
                              value={opt}
                              onChange={(e) => handleOptionChange(optIdx, e.target.value)}
                              placeholder={`Option ${optIdx + 1}`}
                              className="h-9 rounded-lg text-xs bg-white"
                            />
                            {options.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeOption(optIdx)}
                                className="h-9 w-9 shrink-0 inline-flex items-center justify-center text-[#8E8AB0] hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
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
                    <div className="space-y-3 bg-[#F1EEFF]/70 p-4 rounded-xl border border-[#DDD6FE]">
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-xs font-bold text-[#19164B]">
                          Allowed Extensions <span className="text-rose-500">*</span>
                        </Label>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={selectImagesOnly}
                            className="text-[11px] font-semibold text-[#5428D8] px-2 py-1 rounded-lg hover:bg-white transition cursor-pointer"
                          >
                            Images Only
                          </button>
                          <span className="text-[#C7BFFF]">•</span>
                          <button
                            type="button"
                            onClick={selectAllExtensions}
                            className="text-[11px] font-semibold text-[#5E5B85] hover:text-[#19164B] px-2 py-1 rounded-lg hover:bg-white transition cursor-pointer"
                          >
                            Select All
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                        {AVAILABLE_EXTENSIONS.map((ext) => {
                          const isSelected = allowedExtensions.includes(ext);
                          return (
                            <button
                              key={ext}
                              type="button"
                              onClick={() => toggleExtension(ext)}
                              className={`py-2 px-1.5 rounded-lg text-[11px] font-bold border transition text-center cursor-pointer ${
                                isSelected
                                  ? 'bg-[#5428D8] text-white border-[#5428D8] shadow-xs'
                                  : 'bg-white text-[#19164B] border-[#DDD6FE] hover:bg-[#FAF9FF]'
                              }`}
                            >
                              {isSelected ? '✓ ' : ''}.{ext.toLowerCase()}
                            </button>
                          );
                        })}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <Label className="text-xs font-bold text-[#19164B]">
                            Max File Size (MB)
                          </Label>
                          <span className="text-xs font-bold text-[#5428D8]">
                            {maxFileSizeMB} MB
                          </span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          {PRESET_FILE_SIZES.map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setMaxFileSizeMB(sz)}
                              className={`flex-1 py-2 text-xs rounded-lg border font-semibold transition cursor-pointer ${
                                Number(maxFileSizeMB) === sz
                                  ? 'bg-[#5428D8] text-white border-[#5428D8]'
                                  : 'bg-white text-[#19164B] border-[#DDD6FE] hover:bg-[#FAF9FF]'
                              }`}
                            >
                              {sz} MB
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Section 4: Required Toggle + Collapsible Advanced Options */}
                  <div className="space-y-3 pt-1">
                    <label
                      htmlFor="required-toggle"
                      className="flex items-center justify-between p-3 rounded-xl border border-[#E3DCFF] bg-[#FAF9FF] hover:border-[#5428D8]/40 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Checkbox
                          id="required-toggle"
                          checked={required}
                          onChange={(e) => setRequired(e.target.checked)}
                        />
                        <div>
                          <span className="text-xs font-bold text-[#19164B] block">
                            Mandatory / Required Field
                          </span>
                          <span className="text-[11px] text-[#5E5B85]">
                            Respondents must fill this before submitting
                          </span>
                        </div>
                      </div>
                      {required && (
                        <Badge className="text-[10px] py-0 px-2">Required</Badge>
                      )}
                    </label>

                    <div className="rounded-xl border border-[#E3DCFF] bg-[#FAF9FF]/60 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setAdvancedOpen(!advancedOpen)}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-[#19164B] hover:bg-[#F1EEFF]/60 transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <SlidersHorizontal className="h-3.5 w-3.5 text-[#5428D8]" />
                          <span>Advanced Options</span>
                          {placeholder && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F1EEFF] text-[#5428D8]">
                              Configured
                            </span>
                          )}
                        </span>
                        {advancedOpen ? (
                          <ChevronUp className="h-4 w-4 text-[#5E5B85]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#5E5B85]" />
                        )}
                      </button>

                      {advancedOpen && (
                        <div className="p-3.5 pt-2 border-t border-[#E3DCFF] space-y-3 bg-white">
                          {!CHOICE_TYPES.includes(type) && type !== 'file' && (
                            <div className="space-y-1.5">
                              <Label
                                htmlFor="field-placeholder"
                                className="text-xs font-semibold text-[#19164B]"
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
                                className="h-9 text-xs bg-[#FAF9FF]"
                              />
                            </div>
                          )}

                          {editingFieldId && (
                            <div className="space-y-1.5">
                              <Label
                                htmlFor="field-sort-order"
                                className="text-xs font-semibold text-[#19164B]"
                              >
                                Display Position
                              </Label>
                              <Input
                                id="field-sort-order"
                                type="number"
                                min={0}
                                value={sortOrder}
                                onChange={(e) => setSortOrder(e.target.value)}
                                className="h-9 text-xs bg-[#FAF9FF]"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sticky Bottom Primary CTA */}
                <div className="p-4 sm:px-6 border-t border-[#F1EEFF] bg-[#FAF9FF]/90 shrink-0">
                  <Button
                    type="submit"
                    disabled={submittingField}
                    className="w-full h-11 rounded-xl font-bold shadow-md shadow-[#5428D8]/25 text-sm"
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
          </div>

          {/* RIGHT PANEL – CONFIGURED FIELDS */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#E3DCFF] bg-white shadow-card flex flex-col overflow-hidden lg:max-h-[calc(100dvh-6.25rem)]">
              {/* Sticky Panel Header */}
              <div className="px-5 py-4 sm:px-6 border-b border-[#F1EEFF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#F1EEFF] text-[#5428D8] flex items-center justify-center border border-[#DDD6FE] shrink-0">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-[#19164B] leading-tight">
                      Configured Fields ({fields.length})
                    </h2>
                    <p className="text-xs text-[#5E5B85]">
                      Review, edit, and organize your form fields
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  {reordering ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#F1EEFF] text-[#5428D8] border border-[#DDD6FE]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Saving order...
                    </span>
                  ) : fields.length > 1 ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl bg-[#FAF9FF] text-[#5E5B85] border border-[#E3DCFF]">
                      <GripVertical className="h-3.5 w-3.5 text-[#5428D8]" />
                      Drag cards or use arrows to reorder
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Scrollable Field Cards Container */}
              <div className="flex-auto min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain cf-scrollbar p-5 sm:p-6 space-y-4">
                {fields.length === 0 ? (
                  <div className="border-2 border-dashed border-[#DDD6FE] bg-[#FAF9FF] rounded-2xl p-10 sm:p-12 text-center space-y-3">
                    <div className="w-14 h-14 bg-[#F1EEFF] text-[#5428D8] rounded-2xl flex items-center justify-center mx-auto border border-[#DDD6FE]">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <h3 className="font-bold text-[#19164B] text-base">
                      No Fields Added Yet
                    </h3>
                    <p className="text-xs text-[#5E5B85] max-w-sm mx-auto leading-relaxed">
                      Use the <strong>Add New Field</strong> panel on the left to add text questions, dropdowns, file uploads, or encrypted identity fields.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={focusAddField}
                      className="mt-2 h-10 px-4 rounded-xl text-xs font-semibold"
                    >
                      <Plus className="h-4 w-4 mr-1.5" />
                      Create First Field
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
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
                              ? 'border-[#5428D8] ring-2 ring-[#5428D8]/20 shadow-md'
                              : isDragTarget
                              ? 'border-[#5428D8] border-dashed ring-2 ring-[#5428D8]/25 bg-[#F1EEFF]/30'
                              : 'border-[#E3DCFF] hover:border-[#5428D8]/50 hover:shadow-md'
                          } ${isDragging ? 'opacity-50 scale-[0.99]' : ''}`}
                        >
                          {/* Left Accent Bar */}
                          <div
                            className={`absolute inset-y-0 left-0 w-1 rounded-l-2xl transition-colors ${
                              isCurrentEditing
                                ? 'bg-[#5428D8]'
                                : 'bg-[#5428D8]/40 group-hover:bg-[#5428D8]'
                            }`}
                          />

                          <div className="p-4 sm:p-5 pl-5 sm:pl-6 space-y-3">
                            {/* Top Summary Row */}
                            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2.5">
                              <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
                                {canReorder && (
                                  <Tooltip content="Drag card to reorder" side="right">
                                    <span
                                      className="mt-2 h-6 w-5 inline-flex items-center justify-center rounded-md text-[#8E8AB0] hover:text-[#5428D8] hover:bg-[#F1EEFF] cursor-grab active:cursor-grabbing transition-colors shrink-0"
                                      title="Drag card to reorder"
                                      aria-label="Drag card to reorder"
                                    >
                                      <GripVertical className="h-4 w-4" />
                                    </span>
                                  </Tooltip>
                                )}

                                {/* Compact Icon Tile */}
                                <div className="h-9 w-9 rounded-lg bg-[#F1EEFF] text-[#5428D8] border border-[#DDD6FE] flex items-center justify-center shrink-0 mt-0.5">
                                  {FieldIconComp ? (
                                    <FieldIconComp className="w-4 h-4" />
                                  ) : (
                                    <Type className="w-4 h-4" />
                                  )}
                                </div>

                                {/* Title + Aligned Meta Row */}
                                <div className="flex-1 min-w-0 space-y-1">
                                  <h3
                                    title={field.label}
                                    className="text-sm sm:text-[15px] font-bold text-[#19164B] leading-snug line-clamp-2 [overflow-wrap:break-word]"
                                  >
                                    {field.label}
                                  </h3>

                                  <div className="flex items-center flex-wrap gap-1.5">
                                    <span className="text-[11px] font-mono font-bold bg-[#F1EEFF] text-[#5428D8] px-1.5 py-0.5 rounded shrink-0">
                                      #{idx + 1}
                                    </span>
                                    <span className="text-xs text-[#5E5B85] font-medium">
                                      {typeMeta.label || field.type}
                                    </span>
                                    {field.required && (
                                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F1EEFF] text-[#5428D8] border border-[#DDD6FE] shrink-0">
                                        Required
                                      </span>
                                    )}
                                    {isCurrentEditing && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5428D8] text-white shrink-0">
                                        Editing
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Compact Right Action Controls */}
                              <div className="flex items-center gap-1.5 shrink-0 ml-auto pt-0.5">
                                {canReorder && (
                                  <div className="h-8 inline-flex items-center border border-[#E3DCFF] rounded-lg bg-[#FAF9FF] p-0.5">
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
                                        className="h-7 w-7 inline-flex items-center justify-center text-[#5E5B85] hover:text-[#5428D8] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed rounded-md hover:bg-white transition-colors"
                                      >
                                        <ChevronUp className="h-3.5 w-3.5" />
                                      </button>
                                    </Tooltip>
                                    <div className="w-px h-3.5 bg-[#E3DCFF]" />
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
                                        className="h-7 w-7 inline-flex items-center justify-center text-[#5E5B85] hover:text-[#5428D8] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed rounded-md hover:bg-white transition-colors"
                                      >
                                        <ChevronDown className="h-3.5 w-3.5" />
                                      </button>
                                    </Tooltip>
                                  </div>
                                )}

                                <button
                                  type="button"
                                  onClick={() => startEditingField(field)}
                                  className="h-8 px-2.5 rounded-lg border border-[#E3DCFF] bg-white hover:border-[#5428D8] hover:bg-[#F1EEFF]/70 text-xs font-semibold text-[#19164B] hover:text-[#5428D8] shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit className="h-3.5 w-3.5 text-[#5428D8]" />
                                  <span>Edit</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setFieldToDelete(field)}
                                  className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-xs font-semibold text-rose-600 shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </div>

                            {/* Compact Live Field Preview */}
                            <div className="bg-[#FAF9FF] p-3 rounded-xl border border-[#E3DCFF]/80">
                              {field.type === 'text' && (
                                <Input
                                  disabled
                                  placeholder={field.placeholder || 'Short text answer'}
                                  className="h-9 text-xs bg-white text-[#5E5B85] cursor-not-allowed rounded-lg border-[#E3DCFF]"
                                />
                              )}

                              {field.type === 'pan' && (
                                <div className="relative">
                                  <Input
                                    disabled
                                    placeholder={field.placeholder || 'e.g. ABCDE1234F'}
                                    className="h-9 text-xs bg-white text-[#5E5B85] cursor-not-allowed rounded-lg border-[#E3DCFF] font-mono tracking-wider pl-8 uppercase"
                                  />
                                  <CreditCard className="w-3.5 h-3.5 text-[#5428D8] absolute left-2.5 top-2.5 pointer-events-none" />
                                </div>
                              )}

                              {field.type === 'aadhaar' && (
                                <div className="relative">
                                  <Input
                                    disabled
                                    placeholder={field.placeholder || 'e.g. 2345 6789 0123'}
                                    className="h-9 text-xs bg-white text-[#5E5B85] cursor-not-allowed rounded-lg border-[#E3DCFF] font-mono tracking-wider pl-8"
                                  />
                                  <Fingerprint className="w-3.5 h-3.5 text-[#5428D8] absolute left-2.5 top-2.5 pointer-events-none" />
                                </div>
                              )}

                              {field.type === 'email' && (
                                <Input
                                  disabled
                                  placeholder={field.placeholder || 'name@example.com'}
                                  className="h-9 text-xs bg-white text-[#5E5B85] cursor-not-allowed rounded-lg border-[#E3DCFF]"
                                />
                              )}

                              {field.type === 'number' && (
                                <Input
                                  disabled
                                  placeholder={field.placeholder || '0'}
                                  className="h-9 text-xs bg-white text-[#5E5B85] cursor-not-allowed rounded-lg border-[#E3DCFF]"
                                />
                              )}

                              {field.type === 'date' && (
                                <div className="flex items-center space-x-2 bg-white px-3 py-2 rounded-lg border border-[#E3DCFF] text-xs text-[#5E5B85]">
                                  <CalendarDays className="w-3.5 h-3.5 text-[#5428D8]" />
                                  <span>{field.placeholder || 'YYYY-MM-DD (Date Picker)'}</span>
                                </div>
                              )}

                              {field.type === 'textarea' && (
                                <Textarea
                                  disabled
                                  rows={2}
                                  placeholder={field.placeholder || 'Multi-line paragraph answer...'}
                                  className="min-h-[56px] text-xs bg-white text-[#5E5B85] cursor-not-allowed rounded-lg border-[#E3DCFF]"
                                />
                              )}

                              {field.type === 'select' && (
                                <Select
                                  disabled
                                  className="h-9 text-xs bg-white text-[#5E5B85] cursor-not-allowed rounded-lg border-[#E3DCFF]"
                                >
                                  <option>-- Select an option ({(field.options || []).length} choices) --</option>
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => (
                                      <option key={i}>{opt}</option>
                                    ))}
                                </Select>
                              )}

                              {field.type === 'radio' && (
                                <div className="flex flex-wrap gap-2">
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => (
                                      <div
                                        key={i}
                                        className="inline-flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border border-[#E3DCFF] bg-white text-xs text-[#19164B] max-w-full"
                                      >
                                        <span className="h-3 w-3 rounded-full border border-[#5428D8] flex items-center justify-center shrink-0">
                                          {i === 0 && (
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#5428D8]" />
                                          )}
                                        </span>
                                        <span className="break-words min-w-0">{opt}</span>
                                      </div>
                                    ))}
                                </div>
                              )}

                              {field.type === 'checkbox' && (
                                <div className="flex flex-wrap gap-2">
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => (
                                      <div
                                        key={i}
                                        className="inline-flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border border-[#E3DCFF] bg-white text-xs text-[#19164B] max-w-full"
                                      >
                                        <span className="h-3 w-3 rounded border border-[#5428D8] flex items-center justify-center shrink-0">
                                          {i === 0 && (
                                            <Check className="h-2.5 w-2.5 text-[#5428D8]" />
                                          )}
                                        </span>
                                        <span className="break-words min-w-0">{opt}</span>
                                      </div>
                                    ))}
                                </div>
                              )}

                              {field.type === 'file' && (
                                <div className="border border-dashed border-[#C7BFFF] rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2 bg-white text-xs">
                                  <div className="flex items-center gap-2 text-[#19164B] font-medium min-w-0">
                                    <Upload className="h-4 w-4 text-[#5428D8] shrink-0" />
                                    <span className="break-words">
                                      Allowed:{' '}
                                      {(field.options?.allowedExtensions || ['PDF', 'JPG', 'PNG'])
                                        .join(', ')
                                        .toUpperCase()}
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-bold text-[#5428D8] shrink-0">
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

                {/* Dashed Add More Fields Card + Lavender Pro Tip Banner (Matching Reference Image) */}
                {fields.length > 0 && (
                  <button
                    type="button"
                    onClick={focusAddField}
                    className="w-full rounded-2xl border-2 border-dashed border-[#C7BFFF] hover:border-[#5428D8] bg-[#FAF9FF]/60 hover:bg-[#F1EEFF]/70 p-5 text-center transition-all group cursor-pointer"
                  >
                    <div className="h-9 w-9 rounded-full bg-[#5428D8] text-white flex items-center justify-center mx-auto mb-2 shadow-sm group-hover:scale-105 transition-transform">
                      <Plus className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-bold text-[#19164B]">Add More Fields</p>
                    <p className="text-xs text-[#5E5B85] mt-0.5">
                      Click here or configure a new field from the left panel
                    </p>
                  </button>
                )}

                <div className="rounded-xl bg-[#F1EEFF] border border-[#E3DCFF] px-4 py-3 flex items-center gap-2.5 text-xs text-[#19164B]">
                  <Lightbulb className="h-4 w-4 text-[#5428D8] shrink-0" />
                  <span>
                    <strong>Pro Tip:</strong> You can drag and drop fields or use the arrow controls to reorder them.
                  </span>
                </div>
              </div>
            </div>
          </div>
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
                <strong className="text-[#19164B] font-semibold">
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
