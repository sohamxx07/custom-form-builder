import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { getPublicFormUrl, copyTextToClipboard } from '../utils/publicFormUrl';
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
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Delete Field Modal
  const [fieldToDelete, setFieldToDelete] = useState(null);
  const [duplicatingFieldId, setDuplicatingFieldId] = useState(null);
  const [mobilePane, setMobilePane] = useState('canvas'); // 'library' | 'canvas' | 'inspector'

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
      const publishedForm = response.data?.data;
      const publicUrl = getPublicFormUrl(publishedForm);

      if (!publishedForm || !publicUrl) {
        throw new Error('Form published, but the public URL could not be resolved.');
      }

      setForm(publishedForm);
      const msg = response.data?.message || 'Form published successfully!';
      setPublishSuccess(msg);
      setPublishModalOpen(true);

      if (publishedForm?.status === 'published') {
        try {
          if (!window.localStorage.getItem('cf_milestone_first_publish')) {
            window.localStorage.setItem('cf_milestone_first_publish', '1');
            toast.success('Milestone unlocked: Your first form is live! Share the public link to start collecting responses.');
          } else {
            toast.success(msg);
          }
        } catch {
          toast.success(msg);
        }
      } else {
        toast.success(msg);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to publish form. Please try again.';
      setPublishError(msg);
      toast.error(msg);
    } finally {
      setPublishing(false);
    }
  };

  // Copy public link
  const copyPublicLink = async () => {
    const publicUrl = getPublicFormUrl(form);
    if (!publicUrl) {
      toast.error('Public URL is not available yet. Please publish the form first.');
      return;
    }
    const copied = await copyTextToClipboard(publicUrl);
    if (copied) {
      setCopiedLink(true);
      toast.success('Public link copied to clipboard.');
      setTimeout(() => setCopiedLink(false), 2500);
    } else {
      toast.error('Could not copy automatically. Please copy the link manually.');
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
      setMobilePane('inspector');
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

  // Duplicate Field
  const handleDuplicateField = async (field) => {
    if (!field || duplicatingFieldId) return;
    setDuplicatingFieldId(field.id);
    setFieldError('');
    try {
      const payload = {
        label: `${field.label} (Copy)`.slice(0, 100),
        type: field.type,
        placeholder: field.placeholder || null,
        required: Boolean(field.required),
        sortOrder: fields.length,
        options: field.options ?? null,
      };
      const res = await api.post(`/forms/${formId}/fields`, payload);
      setFields((prev) =>
        [...prev, res.data.data].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      );
      toast.success(`Duplicated "${field.label}".`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to duplicate field.');
    } finally {
      setDuplicatingFieldId(null);
    }
  };

  const focusAddField = () => {
    resetFieldEditor();
    setMobilePane('inspector');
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
          <div className="h-12 w-12 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] flex items-center justify-center mb-3">
            <Loader2 className="w-6 h-6 animate-spin text-[#4F46E5]" />
          </div>
          <p className="text-[#0F172A] text-sm font-semibold">Loading Form Studio...</p>
          <p className="text-[#64748B] text-xs mt-1">Preparing your field workspace</p>
        </div>
      </WorkspaceShell>
    );
  }

  if (error && !form) {
    return (
      <WorkspaceShell>
        <div className="max-w-lg mx-auto my-12 bg-[#FFFFFF] rounded-xl border border-[#E2E8F0] p-8 text-center space-y-4">
          <p className="text-base font-display font-semibold text-[#0F172A]">Unable to Load Form</p>
          <p className="text-xs text-[#EF4444]">{error}</p>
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
      variant="studio"
      pageTitle={form?.title || 'Form Studio'}
      activeFormId={formId}
      activeFormTitle={form?.title}
    >
      <div className="flex-1 min-h-0 flex flex-col">
        {/* FLUSH STUDIO TOP TOOLBAR */}
        <div className="bg-white border-b border-[#E2E8F0] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/forms"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] px-2.5 py-1.5 rounded-lg hover:bg-[#F1F5F9] transition-colors duration-micro shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">My Forms</span>
            </Link>
            <div className="h-4 w-px bg-[#E2E8F0] hidden sm:block" />
            <div className="flex items-center gap-2 min-w-0">
              <h1
                title={form?.title || 'Form Studio'}
                className="font-display text-sm sm:text-base font-semibold text-[#0F172A] truncate max-w-[160px] sm:max-w-xs"
              >
                {form?.title || 'Form Studio'}
              </h1>
              {form?.status === 'published' ? (
                <Badge variant="success" className="text-[10px] px-2 py-0 shrink-0">
                  Published
                </Badge>
              ) : (
                <Badge variant="warning" className="text-[10px] px-2 py-0 shrink-0">
                  Draft
                </Badge>
              )}
              <Link
                to={`/forms/${formId}/edit`}
                title="Edit Form Info"
                className="p-1.5 rounded-md text-[#64748B] hover:text-[#4F46E5] hover:bg-[#F1F5F9] transition-colors duration-micro shrink-0"
              >
                <Edit className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Center Studio Mode Switcher */}
          <div className="hidden lg:flex items-center bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-0.5 text-xs font-medium">
            <span className="px-3 py-1 rounded-lg bg-white text-[#4F46E5] font-semibold border border-[#E2E8F0] shadow-2xs">
              Build
            </span>
            <Link
              to={`/forms/${formId}/preview`}
              className="px-3 py-1 rounded-lg text-[#64748B] hover:text-[#0F172A] transition-colors duration-micro inline-flex items-center gap-1.5"
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Preview &amp; Theme</span>
            </Link>
            <Link
              to={`/forms/${formId}/responses`}
              className="px-3 py-1 rounded-lg text-[#64748B] hover:text-[#0F172A] transition-colors duration-micro inline-flex items-center gap-1.5"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Responses</span>
            </Link>
          </div>

          {/* Right Publish & Share Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              aria-live="polite"
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors duration-150 ${
                fieldError
                  ? 'border-[#FECACA] bg-[#FEF2F2] text-[#EF4444]'
                  : reordering || submittingField
                  ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  fieldError
                    ? 'bg-[#EF4444]'
                    : reordering || submittingField
                    ? 'bg-[#F59E0B] animate-pulse'
                    : 'bg-[#10B981]'
                }`}
              />
              {fieldError ? 'Save failed' : reordering || submittingField ? 'Saving...' : 'Saved'}
            </span>
            {form?.status === 'published' && form?.slug && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyPublicLink}
                  className="h-8 px-2.5 text-xs"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#10B981]" />
                      <span className="hidden sm:inline">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Copy Link</span>
                    </>
                  )}
                </Button>
                <a
                  href={`/public/forms/${form.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex"
                >
                  <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Live</span>
                  </Button>
                </a>
              </>
            )}

            <Link to={`/forms/${formId}/preview`} className="lg:hidden">
              <Button type="button" variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                <Eye className="h-3.5 w-3.5" />
              </Button>
            </Link>

            <Button
              type="button"
              size="sm"
              variant={form?.status === 'published' ? 'success' : 'publish'}
              onClick={handlePublishForm}
              disabled={publishing || fields.length === 0}
              className="h-8 px-3.5 text-xs font-semibold"
            >
              {publishing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : form?.status === 'published' ? (
                <>
                  <Rocket className="h-3.5 w-3.5" />
                  <span>Republish</span>
                </>
              ) : (
                <>
                  <Rocket className="h-3.5 w-3.5" />
                  <span>Publish Form</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Mobile/Tablet Studio Pane Switcher (< lg) */}
        <div className="lg:hidden bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 py-2 flex items-center gap-1.5 shrink-0">
          {[
            { id: 'library', label: 'Field Library' },
            { id: 'canvas', label: `Canvas (${fields.length})` },
            { id: 'inspector', label: editingFieldId ? 'Edit Field' : 'Properties' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobilePane(tab.id)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors duration-micro cursor-pointer ${
                mobilePane === tab.id
                  ? 'bg-[#F1F5F9] text-[#4F46E5] font-semibold border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Inline Publish Status Strips */}
        {publishSuccess && (
          <div className="px-4 sm:px-6 py-2 bg-[#10B981]/10 border-b border-[#10B981]/25 text-[#10B981] text-xs flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="flex items-center gap-2 font-semibold min-w-0">
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{publishSuccess}</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {getPublicFormUrl(form) && (
                <>
                  <button
                    type="button"
                    onClick={() => setPublishModalOpen(true)}
                    className="font-semibold underline hover:no-underline cursor-pointer"
                  >
                    View Public URL
                  </button>
                  <button
                    type="button"
                    onClick={copyPublicLink}
                    className="font-semibold underline hover:no-underline cursor-pointer"
                  >
                    {copiedLink ? 'Copied' : 'Copy Link'}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setPublishSuccess('')}
                className="font-bold hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        {publishError && (
          <div className="px-4 sm:px-6 py-2 bg-[#EF4444]/10 border-b border-[#EF4444]/30 text-[#EF4444] text-xs flex items-center justify-between shrink-0">
            <span className="font-medium">{publishError}</span>
            <button
              type="button"
              onClick={() => setPublishError('')}
              className="font-bold hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* FLUSH 3-PANE SPLIT WORKSPACE */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden">
          {/* PANE 1: LEFT FIELD TOOLBOX */}
          <aside
            aria-label="Field Toolbox"
            className={`${
              mobilePane === 'library' ? 'flex' : 'hidden'
            } lg:flex w-full lg:w-64 xl:w-[272px] bg-white border-b lg:border-b-0 lg:border-r border-[#E2E8F0] flex-col shrink-0 min-h-0`}
          >
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between shrink-0">
              <span className="text-xs font-display font-semibold uppercase tracking-wider text-[#0F172A]">
                Field Library
              </span>
              <span className="text-[10px] font-mono font-semibold text-[#64748B]">
                11 types
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto cf-scrollbar p-3 space-y-4">
              {FIELD_CATEGORIES.map((categoryName) => {
                const categoryFields = SUPPORTED_FIELD_TYPES.filter(
                  (item) => item.category === categoryName
                );
                return (
                  <div key={categoryName} className="space-y-1">
                    <p className="px-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#64748B] mb-1.5">
                      {categoryName}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
                      {categoryFields.map((t) => {
                        const Icon = t.icon;
                        const isSelected = type === t.value;
                        return (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() => {
                              setType(t.value);
                              setMobilePane('inspector');
                              if (!editingFieldId) {
                                setTimeout(() => labelInputRef.current?.focus({ preventScroll: true }), 50);
                              }
                            }}
                            title={`${t.label} — ${t.desc}`}
                            className={`px-2.5 py-2 rounded-xl text-left transition-all duration-150 flex items-center gap-2.5 cursor-pointer min-w-0 ${
                              isSelected
                                ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold border border-[#C7D2FE] shadow-2xs'
                                : 'text-[#0F172A] hover:bg-[#F8FAFC] border border-transparent hover:border-[#E2E8F0]'
                            }`}
                          >
                            <span
                              className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 transition-colors duration-micro ${
                                isSelected
                                  ? 'bg-[#4F46E5] text-white'
                                  : 'bg-[#F8FAFC] text-[#4F46E5] border border-[#E2E8F0]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <div className="flex-1 min-w-0">
                              <span className="text-xs font-semibold leading-tight block truncate">
                                {t.label}
                              </span>
                              <span className="text-[10px] text-[#64748B] leading-tight block truncate">
                                {t.desc}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* PANE 2: CENTRAL DOT-GRID CANVAS WITH COHESIVE PAPER FORM SHEET */}
          <section
            aria-label="Form Canvas"
            className={`${
              mobilePane === 'canvas' ? 'block' : 'hidden'
            } lg:block flex-1 min-w-0 min-h-0 overflow-y-auto cf-scrollbar cf-dot-grid p-4 sm:p-6 lg:p-8`}
          >
            <div className="max-w-xl mx-auto space-y-4">
              {/* Reorder Status Strip */}
              <div className="flex items-center justify-between text-xs text-[#64748B] px-1">
                <span className="font-semibold text-[#0F172A]">
                  Form Sheet · {fields.length} {fields.length === 1 ? 'field' : 'fields'}
                </span>
                {reordering ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4F46E5]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Saving order...
                  </span>
                ) : fields.length > 1 ? (
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    <GripVertical className="h-3 w-3 text-[#4F46E5]" />
                    Drag or use arrows to reorder
                  </span>
                ) : null}
              </div>

              {/* COHESIVE PAPER FORM SHEET */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] cf-shadow-soft overflow-hidden">
                {/* Sheet Top Accent & Title Header */}
                <div className="h-1 w-full bg-gradient-to-r from-[#4F46E5] via-[#0284C7] to-[#10B981]" />
                <div className="px-5 py-4 sm:px-6 border-b border-[#E2E8F0]">
                  <h2 className="font-display text-base sm:text-lg font-semibold text-[#0F172A] truncate">
                    {form?.title || 'Untitled Form'}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">
                    {form?.description || 'Click any field below to edit its label, rules, and validation.'}
                  </p>
                </div>

                {fields.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <div className="w-11 h-11 bg-[#4F46E5]/12 text-[#4F46E5] rounded-xl flex items-center justify-center mx-auto border border-[#4F46E5]/25">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h3 className="font-display font-semibold text-[#0F172A] text-sm">
                      Your form canvas is empty
                    </h3>
                    <p className="text-xs text-[#64748B] max-w-xs mx-auto leading-relaxed">
                      Choose a field type from the <strong className="text-[#0F172A]">Field Library</strong> on the left and configure its label in the inspector on the right.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={focusAddField}
                      className="h-8 px-3.5 text-xs font-semibold"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Create First Field
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0]">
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
                          onClick={() => startEditingField(field)}
                          className={`cf-card-studio group relative px-5 py-4 sm:px-6 cursor-pointer ${
                            isCurrentEditing
                              ? 'bg-[#EEF2FF]/65 ring-1 ring-inset ring-[#4F46E5]/60'
                              : isDragTarget
                              ? 'bg-[#F0F9FF] outline-dashed outline-2 -outline-offset-2 outline-[#0284C7]'
                              : 'hover:bg-[#F8FAFC]'
                          } ${isDragging ? 'opacity-50' : ''}`}
                        >
                          <div className="space-y-2.5">
                            {/* Field Row Header */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                {canReorder && (
                                  <Tooltip content="Drag to reorder" side="right">
                                    <span
                                      onClick={(e) => e.stopPropagation()}
                                      className="mt-0.5 h-5 w-4 inline-flex items-center justify-center text-[#64748B] hover:text-[#4F46E5] cursor-grab active:cursor-grabbing shrink-0"
                                      aria-label="Drag to reorder"
                                    >
                                      <GripVertical className="h-3.5 w-3.5" />
                                    </span>
                                  </Tooltip>
                                )}

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center flex-wrap gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                                      {FieldIconComp && (
                                        <FieldIconComp className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                                      )}
                                      <span className="break-words">{field.label}</span>
                                    </span>
                                    {field.required && (
                                      <span className="text-[#EF4444] font-bold text-xs" title="Required">
                                        *
                                      </span>
                                    )}
                                    <span className="text-[10px] font-mono text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 rounded-md">
                                      {typeMeta.label || field.type}
                                    </span>
                                    {isCurrentEditing && (
                                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]">
                                        Editing
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Inline Quick Action Controls */}
                              <div className="flex items-center gap-1 shrink-0">
                                {canReorder && (
                                  <div className="h-7 inline-flex items-center border border-[#E2E8F0] rounded-md bg-[#F8FAFC] p-0.5">
                                    <Tooltip content={idx === 0 ? 'First field' : 'Move up'}>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveFieldByStep(idx, -1);
                                        }}
                                        disabled={idx === 0 || reordering}
                                        aria-label="Move field up"
                                        className="h-6 w-6 inline-flex items-center justify-center text-[#64748B] hover:text-[#4F46E5] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed rounded hover:bg-[#F1F5F9]"
                                      >
                                        <ChevronUp className="h-3.5 w-3.5" />
                                      </button>
                                    </Tooltip>
                                    <div className="w-px h-3 bg-[#E2E8F0]" />
                                    <Tooltip content={idx === fields.length - 1 ? 'Last field' : 'Move down'}>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveFieldByStep(idx, 1);
                                        }}
                                        disabled={idx === fields.length - 1 || reordering}
                                        aria-label="Move field down"
                                        className="h-6 w-6 inline-flex items-center justify-center text-[#64748B] hover:text-[#4F46E5] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed rounded hover:bg-[#F1F5F9]"
                                      >
                                        <ChevronDown className="h-3.5 w-3.5" />
                                      </button>
                                    </Tooltip>
                                  </div>
                                )}

                                <Tooltip content="Duplicate Field">
                                  <button
                                    type="button"
                                    disabled={duplicatingFieldId === field.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDuplicateField(field);
                                    }}
                                    aria-label={`Duplicate ${field.label}`}
                                    className="h-7 w-7 rounded-md border border-transparent hover:border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#64748B] hover:text-[#0284C7] transition-colors duration-micro inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                                  >
                                    {duplicatingFieldId === field.id ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </Tooltip>

                                <Tooltip content="Delete Field">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setFieldToDelete(field);
                                    }}
                                    aria-label={`Delete ${field.label}`}
                                    className="h-7 w-7 rounded-md border border-transparent hover:border-[#EF4444]/30 hover:bg-[#EF4444]/10 text-[#64748B] hover:text-[#EF4444] transition-colors duration-micro inline-flex items-center justify-center cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </Tooltip>
                              </div>
                            </div>

                            {/* Clean Live Input Preview inside the Sheet */}
                            <div>
                              {field.type === 'text' && (
                                <Input
                                  disabled
                                  density="compact"
                                  placeholder={field.placeholder || 'Short text answer'}
                                  className="bg-[#F8FAFC] text-[#64748B] cursor-pointer"
                                />
                              )}
                              {field.type === 'pan' && (
                                <div className="relative">
                                  <Input
                                    disabled
                                    density="compact"
                                    placeholder={field.placeholder || 'e.g. ABCDE1234F'}
                                    className="bg-[#F8FAFC] text-[#64748B] font-mono tracking-wider pl-8 uppercase cursor-pointer"
                                  />
                                  <CreditCard className="w-3.5 h-3.5 text-[#4F46E5] absolute left-2.5 top-2 pointer-events-none" />
                                </div>
                              )}
                              {field.type === 'aadhaar' && (
                                <div className="relative">
                                  <Input
                                    disabled
                                    density="compact"
                                    placeholder={field.placeholder || 'e.g. 2345 6789 0123'}
                                    className="bg-[#F8FAFC] text-[#64748B] font-mono tracking-wider pl-8 cursor-pointer"
                                  />
                                  <Fingerprint className="w-3.5 h-3.5 text-[#4F46E5] absolute left-2.5 top-2 pointer-events-none" />
                                </div>
                              )}
                              {field.type === 'email' && (
                                <Input
                                  disabled
                                  density="compact"
                                  placeholder={field.placeholder || 'name@example.com'}
                                  className="bg-[#F8FAFC] text-[#64748B] cursor-pointer"
                                />
                              )}
                              {field.type === 'number' && (
                                <Input
                                  disabled
                                  density="compact"
                                  placeholder={field.placeholder || '0'}
                                  className="bg-[#F8FAFC] text-[#64748B] cursor-pointer"
                                />
                              )}
                              {field.type === 'date' && (
                                <div className="h-8 flex items-center space-x-2 bg-[#F8FAFC] px-3 rounded-lg border border-[#E2E8F0] text-xs text-[#64748B]">
                                  <CalendarDays className="w-3.5 h-3.5 text-[#0284C7]" />
                                  <span>{field.placeholder || 'YYYY-MM-DD'}</span>
                                </div>
                              )}
                              {field.type === 'textarea' && (
                                <Textarea
                                  disabled
                                  rows={2}
                                  placeholder={field.placeholder || 'Multi-line paragraph answer...'}
                                  className="min-h-[54px] text-xs bg-[#F8FAFC] text-[#64748B] cursor-pointer"
                                />
                              )}
                              {field.type === 'select' && (
                                <Select disabled density="compact" className="bg-[#F8FAFC] text-[#64748B]">
                                  <option>Select an option ({(field.options || []).length} choices)</option>
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => <option key={i}>{opt}</option>)}
                                </Select>
                              )}
                              {field.type === 'radio' && (
                                <div className="flex flex-wrap gap-1.5">
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => (
                                      <span
                                        key={i}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] text-[#0F172A]"
                                      >
                                        <span className="h-2.5 w-2.5 rounded-full border border-[#4F46E5]" />
                                        {opt}
                                      </span>
                                    ))}
                                </div>
                              )}
                              {field.type === 'checkbox' && (
                                <div className="flex flex-wrap gap-1.5">
                                  {Array.isArray(field.options) &&
                                    field.options.map((opt, i) => (
                                      <span
                                        key={i}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] text-[#0F172A]"
                                      >
                                        <span className="h-2.5 w-2.5 rounded border border-[#4F46E5]" />
                                        {opt}
                                      </span>
                                    ))}
                                </div>
                              )}
                              {field.type === 'file' && (
                                <div className="border border-dashed border-[#E2E8F0] rounded-lg px-3 py-2 flex items-center justify-between gap-2 bg-[#F8FAFC] text-[11px]">
                                  <span className="flex items-center gap-1.5 text-[#0F172A] font-medium truncate">
                                    <Upload className="h-3.5 w-3.5 text-[#4F46E5] shrink-0" />
                                    {(field.options?.allowedExtensions || ['PDF', 'JPG', 'PNG'])
                                      .join(', ')
                                      .toUpperCase()}
                                  </span>
                                  <span className="text-[10px] font-mono font-semibold text-[#4F46E5] shrink-0">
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
                    className="w-full py-3.5 border-t border-dashed border-[#E2E8F0] bg-[#F8FAFC]/70 hover:bg-[#F1F5F9]/60 text-xs font-semibold text-[#4F46E5] flex items-center justify-center gap-1.5 transition-colors duration-micro cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Another Field</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* PANE 3: RIGHT PROPERTIES INSPECTOR */}
          <aside
            aria-label="Field Properties Panel"
            className={`${
              mobilePane === 'inspector' ? 'flex' : 'hidden'
            } lg:flex w-full lg:w-80 xl:w-[336px] bg-white border-t lg:border-t-0 lg:border-l border-[#E2E8F0] flex-col shrink-0 min-h-0`}
          >
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="h-4 w-4 text-[#4F46E5] shrink-0" />
                <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#0F172A] truncate">
                  {editingFieldId ? 'Edit Field' : 'Field Properties'}
                </h2>
              </div>
              {editingFieldId && (
                <button
                  type="button"
                  onClick={resetFieldEditor}
                  className="text-[11px] font-semibold text-[#4F46E5] hover:underline cursor-pointer shrink-0"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveField} className="flex-1 min-h-0 flex flex-col">
              <div
                ref={leftPanelBodyRef}
                className="flex-1 min-h-0 overflow-y-auto cf-scrollbar divide-y divide-[#E2E8F0]"
              >
                {fieldError && (
                  <div className="p-3 bg-[#EF4444]/10 text-[#EF4444] text-xs font-medium border-b border-[#EF4444]/30">
                    {fieldError}
                  </div>
                )}

                {/* Section: Selected Type */}
                <div className="p-4 flex items-center justify-between bg-[#F8FAFC]">
                  <span className="text-[11px] font-semibold text-[#64748B]">Input Type</span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#4F46E5]/12 text-[#4F46E5] border border-[#4F46E5]/25">
                    {SUPPORTED_FIELD_TYPES.find((t) => t.value === type)?.label}
                  </span>
                </div>

                {/* Section: Label & Icon */}
                <div className="p-4 space-y-3.5">
                  <div className="space-y-1.5">
                    <Label htmlFor="field-label" className="text-xs font-semibold text-[#0F172A]">
                      Field Label <span className="text-[#EF4444]">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        ref={labelInputRef}
                        id="field-label"
                        type="text"
                        density="compact"
                        maxLength={100}
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        placeholder="e.g. Full Name"
                        required
                        className="pr-12"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#64748B] pointer-events-none">
                        {label.length}/100
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label
                        htmlFor="field-icon-select"
                        className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5"
                      >
                        <span>Field Icon</span>
                        {LiveLabelIcon && <LiveLabelIcon className="w-3.5 h-3.5 text-[#4F46E5]" />}
                      </Label>
                      <button
                        type="button"
                        onClick={() => setCustomIcon('auto')}
                        className="text-[11px] font-semibold text-[#4F46E5] hover:underline cursor-pointer"
                      >
                        Auto
                      </button>
                    </div>
                    <Select
                      id="field-icon-select"
                      density="compact"
                      value={customIcon}
                      onChange={(e) => setCustomIcon(e.target.value)}
                    >
                      {AVAILABLE_FIELD_ICONS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                {/* Section: Type-Specific Rules */}
                {CHOICE_TYPES.includes(type) && (
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold text-[#0F172A]">
                        Options List <span className="text-[#EF4444]">*</span>
                      </Label>
                      <button
                        type="button"
                        onClick={addOption}
                        className="text-[11px] font-semibold text-[#4F46E5] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> Add Option
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-1.5">
                          <span className="text-[11px] font-mono text-[#64748B] w-4 text-center">
                            {optIdx + 1}.
                          </span>
                          <Input
                            type="text"
                            density="compact"
                            value={opt}
                            onChange={(e) => handleOptionChange(optIdx, e.target.value)}
                            placeholder={`Option ${optIdx + 1}`}
                          />
                          {options.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeOption(optIdx)}
                              className="h-8 w-8 shrink-0 inline-flex items-center justify-center text-[#64748B] hover:text-[#EF4444] rounded-md hover:bg-[#EF4444]/10 cursor-pointer"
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
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold text-[#0F172A]">
                        Allowed Extensions <span className="text-[#EF4444]">*</span>
                      </Label>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={selectImagesOnly}
                          className="font-semibold text-[#4F46E5] hover:underline cursor-pointer"
                        >
                          Images
                        </button>
                        <button
                          type="button"
                          onClick={selectAllExtensions}
                          className="font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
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
                            className={`py-1.5 px-1.5 rounded-md text-[11px] font-mono font-semibold border transition-colors duration-micro text-center cursor-pointer ${
                              isSelected
                                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                                : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:bg-[#F1F5F9]'
                            }`}
                          >
                            .{ext.toLowerCase()}
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-[#0F172A]">Max File Size</Label>
                        <span className="text-xs font-mono font-bold text-[#4F46E5]">{maxFileSizeMB} MB</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {PRESET_FILE_SIZES.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setMaxFileSizeMB(sz)}
                            className={`flex-1 py-1.5 text-[11px] font-mono rounded-md border font-semibold transition-colors duration-micro cursor-pointer ${
                              Number(maxFileSizeMB) === sz
                                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                                : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:bg-[#F1F5F9]'
                            }`}
                          >
                            {sz} MB
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Section: Validation & Advanced */}
                <div className="p-4 space-y-3">
                  <label
                    htmlFor="required-toggle"
                    className="flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-semibold text-[#0F172A] block">
                        Required Field
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        Must be filled before submission
                      </span>
                    </div>
                    <Checkbox
                      id="required-toggle"
                      checked={required}
                      onChange={(e) => setRequired(e.target.checked)}
                    />
                  </label>

                  <div className="pt-2 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() => setAdvancedOpen(!advancedOpen)}
                      className="w-full py-1.5 flex items-center justify-between text-xs font-semibold text-[#0F172A] hover:text-[#4F46E5] cursor-pointer"
                    >
                      <span>Advanced Options</span>
                      {advancedOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 text-[#64748B]" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
                      )}
                    </button>

                    {advancedOpen && (
                      <div className="pt-2.5 space-y-3">
                        {!CHOICE_TYPES.includes(type) && type !== 'file' && (
                          <div className="space-y-1">
                            <Label htmlFor="field-placeholder" className="text-[11px] font-semibold text-[#64748B]">
                              {type === 'date' ? 'Help Text' : 'Placeholder Text'}
                            </Label>
                            <Input
                              id="field-placeholder"
                              type="text"
                              density="compact"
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
                            />
                          </div>
                        )}

                        {editingFieldId && (
                          <div className="space-y-1">
                            <Label htmlFor="field-sort-order" className="text-[11px] font-semibold text-[#64748B]">
                              Display Position
                            </Label>
                            <Input
                              id="field-sort-order"
                              type="number"
                              density="compact"
                              min={0}
                              value={sortOrder}
                              onChange={(e) => setSortOrder(e.target.value)}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Docked Primary Save CTA */}
              <div className="p-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] shrink-0">
                <Button
                  type="submit"
                  disabled={submittingField}
                  className="w-full h-10 rounded-lg font-semibold text-xs"
                >
                  {submittingField ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      Saving Field...
                    </>
                  ) : editingFieldId ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1.5" />
                      Update Field
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5 mr-1.5" />
                      Add Field to Form
                    </>
                  )}
                </Button>
              </div>
            </form>
          </aside>
        </div>

        {/* Delete Field Confirmation Dialog */}
        <Dialog open={Boolean(fieldToDelete)} onOpenChange={(open) => !open && setFieldToDelete(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-[#EF4444] flex items-center">
                <Trash2 className="h-5 w-5 mr-2" />
                Delete Field
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to remove{' '}
                <strong className="text-[#0F172A] font-semibold">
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

        {/* Publish Success / Public URL Dialog */}
        <Dialog open={publishModalOpen} onOpenChange={setPublishModalOpen}>
          <DialogContent className="max-w-lg cf-publish-success">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="success" className="text-[11px] font-semibold">
                  Published
                </Badge>
              </div>
              <DialogTitle className="text-xl font-bold">
                Your form is live!
              </DialogTitle>
              <DialogDescription>
                Your form is published and ready to receive responses. Anyone with this public link can submit answers without logging in.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              <Label htmlFor="published-public-url" className="text-xs font-semibold">
                Public Form URL
              </Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  id="published-public-url"
                  readOnly
                  value={getPublicFormUrl(form)}
                  onFocus={(e) => e.target.select()}
                  className="font-mono text-xs flex-1 min-w-0"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={copyPublicLink}
                  className="shrink-0 h-10 px-3.5 text-xs font-semibold"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1.5" />
                      Copy Link
                    </>
                  )}
                </Button>
              </div>
            </div>

            <DialogFooter className="mt-4 gap-2 flex-col-reverse sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPublishModalOpen(false)}
                className="w-full sm:w-auto h-10 px-4 text-xs font-semibold"
              >
                Done
              </Button>
              {getPublicFormUrl(form) && (
                <Button asChild className="w-full sm:w-auto h-10 px-4 text-xs font-semibold">
                  <a
                    href={getPublicFormUrl(form)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                    Open Form
                  </a>
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </WorkspaceShell>
  );
};

export default FormBuilder;
