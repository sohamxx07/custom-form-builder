import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  ArrowLeft,
  Eye,
  CheckCircle2,
  AlertCircle,
  FileUp,
  RotateCcw,
  Palette,
  Monitor,
  Tablet,
  Smartphone,
  X,
  Save,
  Loader2,
  Check,
  Calendar,
  Image as ImageIcon,
  FileText,
  Sparkles,
  Edit,
  Trash2,
  Plus,
  ChevronUp,
  ChevronDown,
  Pencil,
  Type,
  Mail,
  Hash,
  AlignLeft,
  ListFilter,
  Radio,
  CheckSquare,
  CalendarDays,
  CreditCard,
  Fingerprint,
  MoreHorizontal,
  Send,
  Copy,
  ExternalLink,
} from 'lucide-react';
import ThemeCustomizer from '../components/ThemeCustomizer';
import { DEFAULT_THEME, sanitizeTheme, isThemeDark, isTextLight, isColorDark } from '../lib/themePresets';
import { getFieldIconComponent, AVAILABLE_FIELD_ICONS } from '../lib/fieldIcons';
import { getPublicFormUrl, copyTextToClipboard } from '../utils/publicFormUrl';

const SUPPORTED_FIELD_TYPES = [
  { value: 'text', label: 'Single-line Text', icon: Type, desc: 'Short text' },
  { value: 'email', label: 'Email Address', icon: Mail, desc: 'name@mail.com' },
  { value: 'number', label: 'Number', icon: Hash, desc: 'Numeric values' },
  { value: 'date', label: 'Date', icon: CalendarDays, desc: 'Date picker' },
  { value: 'textarea', label: 'Paragraph (Textarea)', icon: AlignLeft, desc: 'Long answers' },
  { value: 'select', label: 'Dropdown Select', icon: ListFilter, desc: 'Single select' },
  { value: 'radio', label: 'Multiple Choice (Radio)', icon: Radio, desc: 'One choice' },
  { value: 'checkbox', label: 'Checkboxes (Multi-select)', icon: CheckSquare, desc: 'Multi-select' },
  { value: 'file', label: 'File / Image Upload', icon: FileUp, desc: 'Docs & images' },
  { value: 'pan', label: 'PAN Card Number', icon: CreditCard, desc: 'ABCDE1234F format' },
  { value: 'aadhaar', label: 'Aadhaar Number', icon: Fingerprint, desc: '12-digit UID' },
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

const FormPreview = () => {
  const { formId } = useParams();
  const { toast } = useToast();

  const [form, setForm] = useState(null);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mode Switcher: 'preview' (default test mode) vs 'edit' (direct inline editor)
  const [viewMode, setViewMode] = useState('preview');

  // Form Details Editing State (Title & Description)
  const [editDetailsOpen, setEditDetailsOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [copiedPublicLink, setCopiedPublicLink] = useState(false);

  // Field Editing / Adding Modal State
  const [fieldModalOpen, setFieldModalOpen] = useState(false);
  const [editingField, setEditingField] = useState(null); // null = add new, object = edit existing
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState('text');
  const [fieldPlaceholder, setFieldPlaceholder] = useState('');
  const [fieldRequired, setFieldRequired] = useState(false);
  const [fieldOptions, setFieldOptions] = useState(['Option 1', 'Option 2']);
  const [fieldAllowedExtensions, setFieldAllowedExtensions] = useState(['PDF', 'JPG', 'PNG']);
  const [fieldMaxFileSizeMB, setFieldMaxFileSizeMB] = useState(5);
  const [fieldCustomIcon, setFieldCustomIcon] = useState('auto');
  const [modalFieldError, setModalFieldError] = useState('');

  // Field Deletion State
  const [fieldToDelete, setFieldToDelete] = useState(null);
  const [deletedFieldIds, setDeletedFieldIds] = useState([]);

  // Staged Form Structure Changes & Persistence State
  const [hasFormChanges, setHasFormChanges] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [formSaveStatus, setFormSaveStatus] = useState(null); // { type: 'success' | 'error', message: string }

  // Field test values in state (for Preview Mode testing)
  const [answers, setAnswers] = useState({});
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  // Theme Customization State
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [lastSavedTheme, setLastSavedTheme] = useState(DEFAULT_THEME);
  const [savingTheme, setSavingTheme] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [themeSidebarOpen, setThemeSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [viewportMode, setViewportMode] = useState('desktop');

  // Fetch Form and Fields
  const fetchFormAndFields = async () => {
    setLoading(true);
    setError('');
    try {
      const [formRes, fieldsRes] = await Promise.all([
        api.get(`/forms/${formId}`),
        api.get(`/forms/${formId}/fields`),
      ]);
      const fetchedForm = formRes.data.data;
      setForm(fetchedForm);
      setFormTitle(fetchedForm.title || '');
      setFormDescription(fetchedForm.description || '');

      // Load saved theme from database or use DEFAULT_THEME
      if (fetchedForm?.theme) {
        const loadedTheme = sanitizeTheme(fetchedForm.theme);
        setTheme(loadedTheme);
        setLastSavedTheme(loadedTheme);
      } else {
        setTheme(DEFAULT_THEME);
        setLastSavedTheme(DEFAULT_THEME);
      }

      const fetchedFields = fieldsRes.data.data || [];
      setFields(fetchedFields);
      setDeletedFieldIds([]);
      setHasFormChanges(false);

      const initialAnswers = {};
      fetchedFields.forEach((field) => {
        if (field.type === 'checkbox') {
          initialAnswers[field.id] = [];
        } else {
          initialAnswers[field.id] = '';
        }
      });
      setAnswers(initialAnswers);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load form preview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFormAndFields();
  }, [formId]);

  const handlePublishFromPreview = async () => {
    if (fields.length === 0) {
      toast.error('Add at least one field in Studio before publishing.', 'Cannot Publish');
      return;
    }
    setPublishing(true);
    try {
      const response = await api.post(`/forms/${formId}/publish`);
      const publishedForm = response.data?.data;
      if (publishedForm) {
        setForm(publishedForm);
      }
      setPublishModalOpen(true);
      toast.success('Form published! Share your public link below.', 'Form is Live');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish form.');
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyPublicLink = async () => {
    const url = getPublicFormUrl(form);
    if (!url) return;
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedPublicLink(true);
      toast.success('Public link copied to clipboard.');
      setTimeout(() => setCopiedPublicLink(false), 2000);
    } else {
      toast.error('Could not copy link automatically. Please copy it manually.');
    }
  };

  // Keep answers state in sync with any newly added/deleted fields
  useEffect(() => {
    setAnswers((prev) => {
      const next = { ...prev };
      fields.forEach((f) => {
        if (next[f.id] === undefined) {
          next[f.id] = f.type === 'checkbox' ? [] : '';
        }
      });
      return next;
    });
  }, [fields]);

  const handleInputChange = (fieldId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [fieldId]: value,
    }));
    if (validationErrors[fieldId]) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy[fieldId];
        return copy;
      });
    }
  };

  const handleCheckboxToggle = (fieldId, optionValue) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[fieldId]) ? prev[fieldId] : [];
      const updated = current.includes(optionValue)
        ? current.filter((v) => v !== optionValue)
        : [...current, optionValue];

      return {
        ...prev,
        [fieldId]: updated,
      };
    });
    if (validationErrors[fieldId]) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy[fieldId];
        return copy;
      });
    }
  };

  const handleFileSelect = (fieldId, file, maxMB, allowedExts) => {
    if (!file) return;

    if (maxMB && file.size > maxMB * 1024 * 1024) {
      toast.error(`File size exceeds the limit of ${maxMB} MB.`);
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (Array.isArray(allowedExts) && allowedExts.length > 0) {
      const lowerExts = allowedExts.map((e) => e.toLowerCase());
      if (!lowerExts.includes(ext)) {
        toast.error(
          `File extension .${ext} is not allowed. Supported extensions: ${allowedExts.join(', ')}`
        );
        return;
      }
    }

    const isImage = file.type.startsWith('image/');
    const localUrl = URL.createObjectURL(file);

    setAnswers((prev) => ({
      ...prev,
      [fieldId]: {
        fileName: file.name,
        size: file.size,
        isImage,
        url: localUrl,
        fileObject: file,
      },
    }));

    if (validationErrors[fieldId]) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy[fieldId];
        return copy;
      });
    }
  };

  const handleResetAnswers = () => {
    const cleared = {};
    fields.forEach((field) => {
      if (field.type === 'checkbox') {
        cleared[field.id] = [];
      } else {
        cleared[field.id] = '';
      }
    });
    setAnswers(cleared);
    setValidationErrors({});
    setTestResult(null);
  };

  const handleResetTheme = () => {
    setTheme(DEFAULT_THEME);
  };

  // Compare theme against last saved theme to detect real changes
  const isThemeChanged = () => {
    if (!lastSavedTheme) return false;
    return (
      theme.preset !== lastSavedTheme.preset ||
      theme.primaryColor !== lastSavedTheme.primaryColor ||
      theme.backgroundColor !== lastSavedTheme.backgroundColor ||
      theme.cardColor !== lastSavedTheme.cardColor ||
      theme.textColor !== lastSavedTheme.textColor ||
      theme.fontFamily !== lastSavedTheme.fontFamily ||
      theme.headerFontSize !== lastSavedTheme.headerFontSize ||
      theme.questionFontSize !== lastSavedTheme.questionFontSize ||
      theme.descriptionFontSize !== lastSavedTheme.descriptionFontSize ||
      theme.cardRadius !== lastSavedTheme.cardRadius ||
      theme.cardShadow !== lastSavedTheme.cardShadow ||
      theme.buttonStyle !== lastSavedTheme.buttonStyle
    );
  };

  // Save customized theme to backend database
  const handleSaveTheme = async () => {
    if (savingTheme) return;
    setSavingTheme(true);
    setSaveStatus(null);

    try {
      const themePayload = {
        ...theme,
        headerImage:
          theme.headerImage &&
          typeof theme.headerImage === 'object' &&
          !String(theme.headerImage.url || '').startsWith('blob:')
            ? theme.headerImage
            : null,
      };

      const response = await api.put(`/forms/${formId}/theme`, {
        theme: themePayload,
      });

      const savedThemeData = sanitizeTheme(response.data.data.theme);
      setLastSavedTheme(savedThemeData);
      setSaveStatus({
        type: 'success',
        message: 'Theme saved successfully!',
      });
      toast.success('Form theme saved.');

      setTimeout(() => {
        setSaveStatus((prev) => (prev?.type === 'success' ? null : prev));
      }, 3500);
    } catch (err) {
      console.error('Error saving theme:', err);
      const errMsg = err.response?.data?.message || 'Failed to save theme. Please try again.';
      setSaveStatus({
        type: 'error',
        message: errMsg,
      });
      toast.error(errMsg);
    } finally {
      setSavingTheme(false);
    }
  };

  // Submit test response in Preview Mode
  const handleTestSubmit = async (e) => {
    e.preventDefault();
    if (viewMode === 'edit') return;

    setTesting(true);
    setValidationErrors({});
    setTestResult(null);

    try {
      const response = await api.post(`/forms/${formId}/test-submit`, { answers });
      setTestResult({
        success: true,
        message: response.data.message || 'Test submission passed all validations!',
      });
    } catch (err) {
      const resData = err.response?.data;
      if (resData?.data?.errors) {
        setValidationErrors(resData.data.errors);
        setTestResult({
          success: false,
          message: resData.message || 'Validation failed. Please correct the highlighted errors.',
        });
      } else {
        setTestResult({
          success: false,
          message: resData?.message || 'Test submission failed.',
        });
      }
    } finally {
      setTesting(false);
    }
  };

  // ==========================================
  // INLINE FORM EDITING ACTIONS
  // ==========================================

  // 1. Move field up in sortOrder
  const handleMoveFieldUp = (index) => {
    if (index <= 0) return;
    setFields((prev) => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy.map((f, i) => ({ ...f, sortOrder: i }));
    });
    setHasFormChanges(true);
  };

  // 2. Move field down in sortOrder
  const handleMoveFieldDown = (index) => {
    setFields((prev) => {
      if (index >= prev.length - 1) return prev;
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy.map((f, i) => ({ ...f, sortOrder: i }));
    });
    setHasFormChanges(true);
  };

  // 3. Open modal to add a new field
  const openAddFieldModal = () => {
    setEditingField(null);
    setFieldLabel('');
    setFieldType('text');
    setFieldPlaceholder('');
    setFieldRequired(false);
    setFieldOptions(['Option 1', 'Option 2']);
    setFieldAllowedExtensions(['PDF', 'JPG', 'PNG']);
    setFieldMaxFileSizeMB(5);
    setFieldCustomIcon('auto');
    setModalFieldError('');
    setFieldModalOpen(true);
  };

  // 4. Open modal to edit existing field
  const openEditFieldModal = (field) => {
    setEditingField(field);
    setFieldLabel(field.label);
    setFieldType(field.type);
    setFieldPlaceholder(field.placeholder || '');
    setFieldRequired(Boolean(field.required));
    setFieldCustomIcon(field.options?.icon || field.icon || 'auto');
    setModalFieldError('');

    if (field.type === 'file' && field.options && typeof field.options === 'object') {
      const exts = Array.isArray(field.options.allowedExtensions)
        ? field.options.allowedExtensions.map((e) => String(e).toUpperCase())
        : ['PDF', 'JPG', 'PNG'];
      setFieldAllowedExtensions(exts);
      setFieldMaxFileSizeMB(field.options.maxFileSizeMB || 5);
      setFieldOptions(['Option 1', 'Option 2']);
    } else if (CHOICE_TYPES.includes(field.type)) {
      setFieldOptions(Array.isArray(field.options) ? field.options : ['Option 1', 'Option 2']);
      setFieldAllowedExtensions(['PDF', 'JPG', 'PNG']);
      setFieldMaxFileSizeMB(5);
    } else {
      setFieldOptions(['Option 1', 'Option 2']);
      setFieldAllowedExtensions(['PDF', 'JPG', 'PNG']);
      setFieldMaxFileSizeMB(5);
    }

    setFieldModalOpen(true);
  };

  // 5. Apply changes from Field Modal
  const handleApplyFieldModal = () => {
    setModalFieldError('');
    if (!fieldLabel.trim()) {
      setModalFieldError('Field label is required.');
      return;
    }

    let fieldOptions = null;
    if (fieldType === 'file') {
      if (!fieldAllowedExtensions || fieldAllowedExtensions.length === 0) {
        setModalFieldError('Please select at least one allowed file extension.');
        return;
      }
      const size = Number(fieldMaxFileSizeMB);
      if (isNaN(size) || size <= 0) {
        setModalFieldError('Maximum file size must be a positive number in MB.');
        return;
      }
      fieldOptions = {
        allowedExtensions: fieldAllowedExtensions.map((e) => e.toLowerCase()),
        maxFileSizeMB: size,
        icon: fieldCustomIcon !== 'auto' ? fieldCustomIcon : undefined,
      };
    } else if (CHOICE_TYPES.includes(fieldType)) {
      fieldOptions = fieldOptions.map((opt) => opt.trim()).filter(Boolean);
      if (fieldOptions.length === 0) {
        setModalFieldError('Please provide at least one valid option.');
        return;
      }
    } else if (fieldCustomIcon !== 'auto') {
      fieldOptions = { icon: fieldCustomIcon };
    }

    if (editingField) {
      setFields((prev) =>
        prev.map((f) =>
          f.id === editingField.id
            ? {
                ...f,
                label: fieldLabel.trim(),
                type: fieldType,
                placeholder: fieldPlaceholder.trim() || null,
                required: fieldRequired,
                options: fieldOptions,
              }
            : f
        )
      );
    } else {
      const newField = {
        id: `temp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        label: fieldLabel.trim(),
        type: fieldType,
        placeholder: fieldPlaceholder.trim() || null,
        required: fieldRequired,
        options: fieldOptions,
        sortOrder: fields.length,
      };
      setFields((prev) => [...prev, newField]);
    }

    setHasFormChanges(true);
    setFieldModalOpen(false);
  };

  // 6. Confirm and delete field
  const handleConfirmDeleteField = () => {
    if (!fieldToDelete) return;
    const targetId = fieldToDelete.id;
    if (!String(targetId).startsWith('temp_')) {
      setDeletedFieldIds((prev) => [...prev, targetId]);
    }
    setFields((prev) => prev.filter((f) => f.id !== targetId));
    setHasFormChanges(true);
    setFieldToDelete(null);
  };

  // 7. Apply Form Details (Title & Description)
  const handleApplyFormDetails = () => {
    if (!formTitle.trim()) {
      toast.error('Form title is required.', 'Missing Title');
      return;
    }
    setForm((prev) => ({
      ...prev,
      title: formTitle.trim(),
      description: formDescription.trim(),
    }));
    setHasFormChanges(true);
    setEditDetailsOpen(false);
  };

  // 8. SAVE ALL CHANGES TO DATABASE (Persistence)
  const handleSaveChanges = async () => {
    if (savingForm) return;
    setSavingForm(true);
    setFormSaveStatus(null);

    try {
      // Step A: Update Form Details if changed
      const titleChanged = formTitle.trim() !== form.title;
      const descChanged = (formDescription || '').trim() !== (form.description || '');
      if (titleChanged || descChanged) {
        await api.put(`/forms/${formId}`, {
          title: formTitle.trim(),
          description: formDescription.trim() || '',
        });
      }

      // Step B: Delete marked fields
      for (const delId of deletedFieldIds) {
        if (!String(delId).startsWith('temp_')) {
          try {
            await api.delete(`/forms/${formId}/fields/${delId}`);
          } catch (e) {
            console.warn(`Failed to delete field ${delId}:`, e.message);
          }
        }
      }

      // Step C: Update existing and create new fields
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        const isNew = String(f.id).startsWith('temp_');
        const payload = {
          label: f.label,
          type: f.type,
          placeholder: f.placeholder || null,
          required: Boolean(f.required),
          sortOrder: i,
          options: f.options,
        };

        if (isNew) {
          await api.post(`/forms/${formId}/fields`, payload);
        } else {
          await api.put(`/forms/${formId}/fields/${f.id}`, payload);
        }
      }

      // Step D: Re-fetch authoritative fresh data from backend
      const [formRes, fieldsRes] = await Promise.all([
        api.get(`/forms/${formId}`),
        api.get(`/forms/${formId}/fields`),
      ]);

      const updatedForm = formRes.data.data;
      const updatedFields = fieldsRes.data.data || [];

      setForm(updatedForm);
      setFormTitle(updatedForm.title || '');
      setFormDescription(updatedForm.description || '');
      setFields(updatedFields);
      setDeletedFieldIds([]);
      setHasFormChanges(false);

      setFormSaveStatus({
        type: 'success',
        message: 'Form details and fields saved successfully!',
      });

      setTimeout(() => {
        setFormSaveStatus((prev) => (prev?.type === 'success' ? null : prev));
      }, 3500);
    } catch (err) {
      console.error('Error saving form changes:', err);
      setFormSaveStatus({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save form changes. Please try again.',
      });
    } finally {
      setSavingForm(false);
    }
  };

  if (loading) {
    return (
      <div className="h-dvh max-h-dvh bg-[#F8FAFC] flex flex-col justify-center items-center px-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-[#0F172A]">Loading form preview &amp; theme...</p>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="h-dvh max-h-dvh bg-[#F8FAFC] flex flex-col justify-center items-center px-4">
        <Card className="max-w-md w-full p-8 text-center bg-[#FFFFFF] border-[#E2E8F0]">
          <AlertCircle className="w-12 h-12 text-[#EF4444] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#0F172A] mb-2">Error Loading Form</h2>
          <p className="text-sm text-[#64748B] mb-6">{error || 'Form could not be found.'}</p>
          <Link to={`/forms/${formId}/builder`}>
            <Button className="w-full font-semibold">Back to Form Studio</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const currentRadius = theme.cardRadius || theme.borderRadius || '12px';
  const currentShadow = theme.cardShadow || theme.shadow || 'sm';
  const currentPreset = theme.preset || theme.activePreset || 'minimal';
  const hasUnsavedChanges = isThemeChanged();

  // Determine if theme is dark using robust perceived luminance & preset checks
  const isDark = isThemeDark(theme);

  // Determine shadow class based on theme.cardShadow
  const getShadowClass = () => {
    switch (currentShadow) {
      case 'none':
        return 'shadow-none';
      case 'sm':
        return 'shadow-xs';
      case 'md':
        return 'shadow-md';
      case 'xl':
        return 'shadow-xl shadow-black/10';
      default:
        return 'shadow-xs';
    }
  };

  // Determine card style object
  const cardStyle = {
    backgroundColor: theme.cardColor,
    color: theme.textColor,
    borderRadius: currentRadius,
    fontFamily: theme.fontFamily,
  };

  // Theme-adaptive input styles with guaranteed high contrast
  const inputTextColor = isDark
    ? (isTextLight(theme.textColor) ? theme.textColor : '#F8FAFC')
    : (isColorDark(theme.textColor) ? theme.textColor : '#0F172A');

  const inputStyle = {
    borderRadius: currentRadius,
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.95)',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.12)',
    color: inputTextColor,
    fontFamily: theme.fontFamily,
  };

  // Determine submit button styling
  const renderSubmitButton = () => {
    let styleProps = {};
    let customClassName = 'font-semibold transition-all px-7 py-3 text-sm h-12 shrink-0 shadow-sm';

    if (theme.buttonStyle === 'solid') {
      styleProps = {
        backgroundColor: theme.primaryColor,
        color: '#ffffff',
        borderRadius: currentRadius,
      };
    } else if (theme.buttonStyle === 'gradient') {
      styleProps = {
        background: `linear-gradient(135deg, ${theme.primaryColor}, #8B5CF6)`,
        color: '#ffffff',
        borderRadius: currentRadius,
      };
    } else if (theme.buttonStyle === 'pill') {
      styleProps = {
        backgroundColor: theme.primaryColor,
        color: '#ffffff',
        borderRadius: '9999px',
      };
      customClassName += ' px-9';
    } else if (theme.buttonStyle === 'outline') {
      styleProps = {
        borderColor: theme.primaryColor,
        color: theme.primaryColor,
        backgroundColor: 'transparent',
        borderWidth: '2px',
        borderRadius: currentRadius,
      };
      customClassName += ' hover:bg-slate-100/30';
    }

    return (
      <Button
        type="submit"
        disabled={testing || fields.length === 0}
        style={styleProps}
        className={customClassName}
      >
        {testing ? (
          <span className="flex items-center gap-2">
            <span className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent" />
            Validating...
          </span>
        ) : (
          'Submit Response'
        )}
      </Button>
    );
  };

  return (
    <div className="h-dvh max-h-dvh w-full flex flex-col overflow-hidden bg-[#F8FAFC]">
      {/* TWO-LEVEL RESPONSIVE STUDIO TOOLBAR */}
      <header className="bg-white text-[#0F172A] border-b border-[#E2E8F0] shrink-0 z-30 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {/* ROW 1: Back Navigation, Form Title, Mode Indicator & Mobile More Menu */}
        <div className="px-3 sm:px-5 lg:px-6 py-2.5 flex items-center justify-between gap-2.5 sm:gap-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
            <Link
              to={`/forms/${formId}/builder`}
              className="h-9 px-2.5 sm:px-3.5 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1.5 transition-colors shrink-0"
              title="Back to Studio"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Back to Studio</span>
              <span className="sm:hidden">Studio</span>
            </Link>

            <div className="h-4 w-px bg-[#CBD5E1] hidden sm:block shrink-0" />

            <h1
              title={form?.title || 'Form Preview'}
              className="font-bold text-xs sm:text-sm lg:text-[15px] text-[#0F172A] truncate min-w-0 flex-1"
            >
              {form?.title || 'Form Preview'}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Mode Indicator Badge (Tablet & Desktop) */}
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] py-1 px-3 rounded-full font-semibold border transition-colors ${
                viewMode === 'edit'
                  ? 'bg-[#4F46E5]/12 text-[#4F46E5] border-[#4F46E5]/30'
                  : 'bg-[#F1F5F9] text-[#0F172A] border-[#E2E8F0]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  viewMode === 'edit' ? 'bg-[#4F46E5]' : 'bg-[#10B981]'
                }`}
              />
              {viewMode === 'edit' ? 'Edit Mode' : 'Preview Mode'}
            </span>

            {/* Mobile More Actions Menu (< 768px) */}
            <div className="md:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <button
                    type="button"
                    aria-label="More actions"
                    title="Theme & Form Actions"
                    className="relative h-9 w-9 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#0F172A] inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                    {(hasUnsavedChanges || hasFormChanges) && (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#4F46E5] ring-2 ring-[#F1F5F9]" />
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="right" className="w-56">
                  <DropdownMenuItem
                    onClick={() => setThemeSidebarOpen(!themeSidebarOpen)}
                    className="justify-between font-semibold"
                  >
                    <span className="flex items-center gap-2">
                      <Palette className="h-4 w-4 text-[#4F46E5]" />
                      <span>{themeSidebarOpen ? 'Hide Theme Settings' : 'Theme Settings'}</span>
                    </span>
                    {currentPreset !== 'minimal' && (
                      <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    )}
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => {
                      if (hasUnsavedChanges && !savingTheme) handleSaveTheme();
                    }}
                    disabled={savingTheme || !hasUnsavedChanges}
                    className={`justify-between font-semibold ${
                      !hasUnsavedChanges ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {savingTheme ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#10B981]" />
                      ) : (
                        <Save className="h-4 w-4 text-[#10B981]" />
                      )}
                      <span>{savingTheme ? 'Saving Theme...' : 'Save Theme'}</span>
                    </span>
                    {hasUnsavedChanges && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#10B981]/15 text-[#10B981]">
                        Unsaved
                      </span>
                    )}
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  {viewMode === 'edit' ? (
                    <>
                      <DropdownMenuItem onClick={openAddFieldModal} className="font-semibold">
                        <Plus className="h-4 w-4 mr-2 text-[#4F46E5]" />
                        Add Field
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          if (hasFormChanges && !savingForm) handleSaveChanges();
                        }}
                        disabled={savingForm || !hasFormChanges}
                        className={`justify-between font-semibold ${
                          !hasFormChanges ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Save className="h-4 w-4 text-[#0284C7]" />
                          <span>{savingForm ? 'Saving Changes...' : 'Save Changes'}</span>
                        </span>
                        {hasFormChanges && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B]">
                            Unsaved
                          </span>
                        )}
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <DropdownMenuItem onClick={handleResetAnswers} className="font-semibold">
                      <RotateCcw className="h-4 w-4 mr-2 text-[#64748B]" />
                      Clear Answers
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    onClick={handlePublishFromPreview}
                    disabled={publishing || fields.length === 0}
                    className="font-semibold text-[#4F46E5]"
                  >
                    <Send className="h-4 w-4 mr-2 text-[#4F46E5]" />
                    <span>{publishing ? 'Publishing...' : form?.status === 'published' ? 'Published (Share)' : 'Publish Form'}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* ROW 2: Mode Switcher, Device Selector, Primary Actions & Overflow Menu */}
        <div className="px-3 sm:px-5 lg:px-6 py-2 bg-[#FFFFFF] border-t border-[#E2E8F0] flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Preview / Edit Form Segmented Control */}
          <div className="flex items-center bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`h-8 px-2.5 sm:px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-micro cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              className={`h-8 px-2.5 sm:px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-micro cursor-pointer ${
                viewMode === 'edit'
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Edit className="h-3.5 w-3.5 shrink-0" />
              <span>Edit Form</span>
              {hasFormChanges && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#F8FAFC] animate-pulse" />
              )}
            </button>
          </div>

          {/* Center: Responsive Device Preview Selector */}
          <div
            role="group"
            aria-label="Device preview selector"
            className="flex items-center bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] shrink-0"
          >
            {[
              { id: 'desktop', label: 'Desktop', icon: Monitor },
              { id: 'tablet', label: 'Tablet', icon: Tablet },
              { id: 'mobile', label: 'Mobile', icon: Smartphone },
            ].map((device) => {
              const Icon = device.icon;
              const isSelected = viewportMode === device.id;
              return (
                <button
                  key={device.id}
                  type="button"
                  onClick={() => setViewportMode(device.id)}
                  title={`${device.label} Preview`}
                  aria-label={`${device.label} Preview`}
                  aria-pressed={isSelected}
                  className={`h-8 w-8 xl:w-auto xl:px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#4F46E5] text-white shadow-xs font-bold'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-white/70'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xl:inline">{device.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Tablet & Desktop Action Group (>= 768px) */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {/* Desktop Edit Mode Primary Actions (>= 1024px) */}
            {viewMode === 'edit' && (
              <div className="hidden lg:flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openAddFieldModal}
                  className="h-9 px-3 rounded-xl text-xs font-semibold bg-white border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <Plus className="h-3.5 w-3.5 mr-1.5" />
                  Add Field
                </Button>

                <Button
                  size="sm"
                  onClick={handleSaveChanges}
                  disabled={savingForm || !hasFormChanges}
                  className={`h-9 px-3.5 rounded-xl font-bold text-xs transition-colors duration-micro inline-flex items-center gap-1.5 ${
                    hasFormChanges
                      ? 'bg-[#4F46E5] hover:bg-[#4338CA] text-white'
                      : 'bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0] cursor-not-allowed'
                  }`}
                  title={hasFormChanges ? 'Save form details and field changes' : 'No unsaved field changes'}
                >
                  {savingForm ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" />
                      <span>Save Changes</span>
                      {hasFormChanges && (
                        <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                      )}
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Desktop Clear Answers (>= 1024px) */}
            {viewMode === 'preview' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetAnswers}
                className="hidden lg:inline-flex h-9 px-3 rounded-xl text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-white"
                title="Clear test inputs"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                Clear Answers
              </Button>
            )}

            <div className="hidden lg:block h-5 w-px bg-[#CBD5E1] mx-0.5" />

            {/* Save Theme Button (Tablet & Desktop) */}
            <Button
              size="sm"
              onClick={handleSaveTheme}
              disabled={savingTheme || !hasUnsavedChanges}
              className={`h-9 px-3.5 rounded-xl font-semibold text-xs shadow-xs transition-all inline-flex items-center gap-1.5 ${
                hasUnsavedChanges
                  ? 'bg-[#10B981] hover:bg-[#059669] text-white'
                  : 'bg-white text-[#64748B] border border-[#E2E8F0] cursor-not-allowed hover:bg-white'
              }`}
              title={hasUnsavedChanges ? 'Save customized theme to database' : 'Theme is up to date'}
            >
              {savingTheme ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Theme</span>
                  {hasUnsavedChanges && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                  )}
                </>
              )}
            </Button>

            {/* Theme Settings Drawer / Sidebar Toggle */}
            <Button
              size="sm"
              onClick={() => setThemeSidebarOpen(!themeSidebarOpen)}
              className={`h-9 px-3.5 rounded-xl font-semibold text-xs transition-colors duration-micro inline-flex items-center gap-1.5 ${
                themeSidebarOpen
                  ? 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
                  : 'bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] hover:bg-[#E2E8F0]'
              }`}
            >
              <Palette className="h-3.5 w-3.5 text-current shrink-0" />
              <span>Theme Settings</span>
              {currentPreset !== 'minimal' && (
                <span className="h-2 w-2 rounded-full bg-[#10B981] animate-pulse" />
              )}
            </Button>

            {/* Publish / Share Live Form */}
            <Button
              type="button"
              size="sm"
              variant={form?.status === 'published' ? 'success' : 'publish'}
              onClick={handlePublishFromPreview}
              disabled={publishing || fields.length === 0}
              className="h-9 px-3.5 rounded-xl text-xs font-semibold"
            >
              {publishing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : form?.status === 'published' ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Published</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Publish</span>
                </>
              )}
            </Button>

            {/* Tablet Secondary Overflow Menu (768px - 1023px) */}
            <div className="lg:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <button
                    type="button"
                    aria-label="More editor actions"
                    title="More actions"
                    className="relative h-9 w-9 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#0F172A] inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                    {viewMode === 'edit' && hasFormChanges && (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#4F46E5] ring-2 ring-[#F1F5F9]" />
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="right" className="w-52">
                  {viewMode === 'edit' ? (
                    <>
                      <DropdownMenuItem onClick={openAddFieldModal} className="font-semibold">
                        <Plus className="h-4 w-4 mr-2 text-[#4F46E5]" />
                        Add Field
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          if (hasFormChanges && !savingForm) handleSaveChanges();
                        }}
                        disabled={savingForm || !hasFormChanges}
                        className={`justify-between font-semibold ${
                          !hasFormChanges ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Save className="h-4 w-4 text-[#0284C7]" />
                          <span>{savingForm ? 'Saving Changes...' : 'Save Changes'}</span>
                        </span>
                        {hasFormChanges && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B]">
                            Unsaved
                          </span>
                        )}
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <DropdownMenuItem onClick={handleResetAnswers} className="font-semibold">
                      <RotateCcw className="h-4 w-4 mr-2 text-[#64748B]" />
                      Clear Answers
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    onClick={handlePublishFromPreview}
                    disabled={publishing || fields.length === 0}
                    className="font-semibold text-[#4F46E5]"
                  >
                    <Send className="h-4 w-4 mr-2 text-[#4F46E5]" />
                    <span>{publishing ? 'Publishing...' : form?.status === 'published' ? 'Published (Share)' : 'Publish Form'}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* FEEDBACK STATUS BANNERS */}
      {formSaveStatus && (
        <div
          className={`shrink-0 px-4 py-2 text-xs font-semibold flex items-center justify-between border-b transition-all ${
            formSaveStatus.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            {formSaveStatus.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{formSaveStatus.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFormSaveStatus(null)}
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {saveStatus && (
        <div
          className={`shrink-0 px-4 py-2 text-xs font-semibold flex items-center justify-between border-b transition-all ${
            saveStatus.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            {saveStatus.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{saveStatus.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveStatus(null)}
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* MAIN WORKSPACE (LIVE PREVIEW CANVAS + THEME SIDEBAR) */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden relative">
        {/* LEFT / CENTER: SCROLLABLE CANVAS */}
        <main
          data-scroll-reset="true"
          className="flex-1 min-h-0 min-w-0 overflow-y-auto cf-scrollbar overflow-x-hidden p-4 sm:p-6 lg:p-10 transition-colors duration-200"
          style={{
            backgroundColor: theme.backgroundColor,
            fontFamily: theme.fontFamily,
          }}
        >
          <div
            className={`mx-auto transition-all duration-300 space-y-5 ${
              viewportMode === 'mobile'
                ? 'max-w-sm rounded-3xl p-3 border-[5px] border-[#E2E8F0] bg-[#F1F5F9]/60 shadow-2xl'
                : viewportMode === 'tablet'
                ? 'max-w-xl rounded-3xl p-4 border-[4px] border-[#E2E8F0] bg-[#F1F5F9]/40 shadow-xl'
                : 'max-w-2xl'
            }`}
          >
            {viewportMode !== 'desktop' && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A] text-[11px] font-semibold">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4F46E5]" />
                  {viewportMode === 'mobile' ? 'Mobile Device Frame' : 'Tablet Device Frame'}
                </span>
                <span className="font-mono text-[#4F46E5]">
                  {viewportMode === 'mobile' ? '390px' : '768px'}
                </span>
              </div>
            )}
            {/* EDIT MODE INFORMATIONAL BANNER */}
            {viewMode === 'edit' && (
              <div className="p-3.5 rounded-xl border border-[#4F46E5]/30 bg-[#FFFFFF] text-[#0F172A] text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#4F46E5] animate-pulse shrink-0" />
                  <span className="font-semibold">
                    Edit Mode active: Reorder, configure, or add questions directly in this preview.
                  </span>
                </div>
                {hasFormChanges && (
                  <Button
                    size="sm"
                    onClick={handleSaveChanges}
                    disabled={savingForm}
                    className="h-7 px-2.5 text-xs font-bold shrink-0 ml-2"
                  >
                    Save Changes
                  </Button>
                )}
              </div>
            )}

            {/* TEST SUBMISSION RESULT BANNER (Preview Mode Only) */}
            {viewMode === 'preview' && testResult && (
              <div
                className={`p-4 rounded-xl border text-sm flex items-start gap-3 shadow-xs animate-in fade-in duration-200 ${
                  testResult.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-red-50 border-red-200 text-red-950'
                }`}
              >
                {testResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="font-bold text-sm">
                    {testResult.success ? 'Validation Test Passed!' : 'Validation Test Failed'}
                  </p>
                  <p className="text-xs opacity-90 mt-0.5">{testResult.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTestResult(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* FORM HEADER CARD */}
            <div
              className={`border transition-all overflow-hidden ${getShadowClass()} ${
                viewMode === 'edit' ? 'ring-1 ring-indigo-400/50' : ''
              }`}
              style={{
                ...cardStyle,
                borderTop: `6px solid ${theme.primaryColor}`,
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
              }}
            >
              {/* Optional Header Image Banner */}
              {theme.headerImage && (
                <div className="w-full h-36 sm:h-44 bg-slate-100 overflow-hidden relative">
                  <img
                    src={theme.headerImage.url}
                    alt={theme.headerImage.name || 'Form Header Banner'}
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `linear-gradient(to bottom, transparent 65%, ${theme.cardColor})`,
                    }}
                  />
                </div>
              )}

              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider"
                    style={{
                      backgroundColor: `${theme.primaryColor}18`,
                      color: theme.primaryColor,
                    }}
                  >
                    <Sparkles className="w-3 h-3" />
                    Custom Form
                  </span>

                  {/* EDIT FORM DETAILS BUTTON (When in Edit Mode) */}
                  {viewMode === 'edit' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditDetailsOpen(true)}
                      className="h-7 text-xs font-semibold gap-1 bg-white/90 hover:bg-white text-slate-800 border-slate-200"
                    >
                      <Pencil className="w-3 h-3 text-indigo-600" />
                      <span>Edit Title & Info</span>
                    </Button>
                  )}
                </div>

                <h1
                  className="font-black tracking-tight leading-tight transition-all"
                  style={{
                    fontSize: theme.headerFontSize,
                    color: theme.textColor,
                    fontFamily: theme.fontFamily,
                  }}
                >
                  {form?.title}
                </h1>

                {form?.description ? (
                  <p
                    className="mt-3 whitespace-pre-line leading-relaxed transition-all"
                    style={{
                      fontSize: theme.descriptionFontSize,
                      color: theme.textColor,
                      opacity: 0.85,
                      fontFamily: theme.fontFamily,
                    }}
                  >
                    {form.description}
                  </p>
                ) : (
                  viewMode === 'edit' && (
                    <p
                      onClick={() => setEditDetailsOpen(true)}
                      className="mt-3 text-xs italic opacity-60 cursor-pointer hover:opacity-100 flex items-center gap-1 text-slate-400"
                    >
                      <Plus className="w-3 h-3" /> Click to add form description or instructions...
                    </p>
                  )
                )}

                <div
                  className="mt-6 pt-4 border-t flex items-center justify-between text-xs transition-opacity"
                  style={{
                    borderColor: `${theme.textColor}15`,
                    color: theme.textColor,
                    opacity: 0.7,
                  }}
                >
                  <span className="font-medium">
                    {fields.length} {fields.length === 1 ? 'Question' : 'Questions'}
                  </span>
                  <span className="text-red-500 font-semibold flex items-center gap-1">
                    <span>*</span> Required questions marked
                  </span>
                </div>
              </div>
            </div>

            {/* FORM FIELDS LIST */}
            <form onSubmit={handleTestSubmit} className="space-y-4">
              {fields.map((field, idx) => {
                const fieldAnswer = answers[field.id];
                const hasError = validationErrors[field.id];
                const fileOpts = field.options || {};
                const allowedExts = fileOpts.allowedExtensions || [];
                const maxMB = fileOpts.maxFileSizeMB || 5;
                const FieldIcon = getFieldIconComponent(field);

                return (
                  <div
                    key={field.id}
                    className={`border transition-all p-6 sm:p-7 ${getShadowClass()} ${
                      hasError ? 'ring-2 ring-red-400' : ''
                    } ${
                      viewMode === 'edit'
                        ? 'hover:border-indigo-400/80 relative group ring-1 ring-transparent hover:ring-indigo-200'
                        : ''
                    }`}
                    style={{
                      ...cardStyle,
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                    }}
                  >
                    {/* FIELD HEADER: ICON, LABEL, AND EDIT TOOLBAR */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      {/* Left: Icon Badge & Label */}
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        {FieldIcon && (
                          <span
                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg transition-transform shrink-0 shadow-2xs"
                            style={{
                              backgroundColor: `${theme.primaryColor}14`,
                              color: theme.primaryColor,
                            }}
                          >
                            <FieldIcon className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <Label
                          className="font-bold tracking-tight text-sm leading-snug truncate cursor-pointer"
                          style={{
                            fontSize: theme.questionFontSize,
                            color: theme.textColor,
                            fontFamily: theme.fontFamily,
                          }}
                        >
                          {field.label}
                          {field.required && (
                            <span className="text-red-500 ml-1 font-bold" title="Required field">*</span>
                          )}
                        </Label>
                        {field.required && (
                          <span
                            className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0"
                            style={{
                              borderColor: `${theme.textColor}20`,
                              color: theme.textColor,
                              opacity: 0.65,
                            }}
                          >
                            Required
                          </span>
                        )}
                      </div>

                      {/* Right: INLINE CONTROLS (WHEN IN EDIT MODE) */}
                      {viewMode === 'edit' && (
                        <div className="flex items-center space-x-1 shrink-0 bg-slate-100/90 p-1 rounded-xl border border-slate-200 shadow-2xs">
                          {/* Move Up */}
                          <button
                            type="button"
                            onClick={() => handleMoveFieldUp(idx)}
                            disabled={idx === 0}
                            title="Move field up"
                            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-25 disabled:cursor-not-allowed transition"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          {/* Move Down */}
                          <button
                            type="button"
                            onClick={() => handleMoveFieldDown(idx)}
                            disabled={idx === fields.length - 1}
                            title="Move field down"
                            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-25 disabled:cursor-not-allowed transition"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <div className="w-px h-3.5 bg-slate-200 mx-0.5" />
                          {/* Edit Field */}
                          <button
                            type="button"
                            onClick={() => openEditFieldModal(field)}
                            title="Edit field settings"
                            className="p-1 rounded-lg text-[#4F46E5] hover:text-[#4338CA] hover:bg-[#F1F5F9] transition flex items-center gap-1 px-1.5 text-xs font-semibold"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>
                          {/* Delete Field */}
                          <button
                            type="button"
                            onClick={() => setFieldToDelete(field)}
                            title="Delete field"
                            className="p-1 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* INPUTS CONTAINER: Interactivity disabled in Edit Mode to allow seamless card control clicks */}
                    <div className={viewMode === 'edit' ? 'pointer-events-none opacity-85 select-none' : ''}>
                      {/* 1. Single-line Text */}
                      {field.type === 'text' && (
                        <Input
                          type="text"
                          value={fieldAnswer || ''}
                          onChange={(e) => handleInputChange(field.id, e.target.value)}
                          placeholder={field.placeholder || 'Enter your response...'}
                          className="h-11 px-3.5 text-sm transition-all focus-visible:ring-2"
                          style={inputStyle}
                          data-dark={isDark ? "true" : "false"}
                        />
                      )}

                      {/* PAN Card Input */}
                      {field.type === 'pan' && (
                        <div className="space-y-1.5">
                          <div className="relative">
                            <Input
                              type="text"
                              value={fieldAnswer || ''}
                              onChange={(e) => {
                                const upper = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
                                handleInputChange(field.id, upper);
                              }}
                              placeholder={field.placeholder || 'e.g. ABCDE1234F'}
                              maxLength={10}
                              className="h-11 pl-10 pr-3.5 text-sm font-mono tracking-wider uppercase transition-all focus-visible:ring-2"
                              style={inputStyle}
                              data-dark={isDark ? "true" : "false"}
                            />
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none opacity-50">
                              <CreditCard className="w-4 h-4" />
                            </div>
                          </div>
                          <p className="text-[11px] opacity-60 flex items-center gap-1">
                            <span>Format: 5 letters, 4 numbers, 1 letter (e.g. ABCDE1234F)</span>
                          </p>
                        </div>
                      )}

                      {/* Aadhaar Number Input */}
                      {field.type === 'aadhaar' && (
                        <div className="space-y-1.5">
                          <div className="relative">
                            <Input
                              type="text"
                              value={fieldAnswer || ''}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                                const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
                                handleInputChange(field.id, formatted);
                              }}
                              placeholder={field.placeholder || 'e.g. 2345 6789 0123'}
                              maxLength={14}
                              className="h-11 pl-10 pr-3.5 text-sm font-mono tracking-wider transition-all focus-visible:ring-2"
                              style={inputStyle}
                              data-dark={isDark ? "true" : "false"}
                            />
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none opacity-50">
                              <Fingerprint className="w-4 h-4" />
                            </div>
                          </div>
                          <p className="text-[11px] opacity-60 flex items-center gap-1">
                            <span>12-digit number (cannot start with 0 or 1). Format validation only.</span>
                          </p>
                        </div>
                      )}

                      {/* 2. Email Address */}
                      {field.type === 'email' && (
                        <Input
                          type="email"
                          value={fieldAnswer || ''}
                          onChange={(e) => handleInputChange(field.id, e.target.value)}
                          placeholder={field.placeholder || 'name@example.com'}
                          className="h-11 px-3.5 text-sm transition-all focus-visible:ring-2"
                          style={inputStyle}
                          data-dark={isDark ? "true" : "false"}
                        />
                      )}

                      {/* 3. Numeric Input */}
                      {field.type === 'number' && (
                        <Input
                          type="number"
                          value={fieldAnswer || ''}
                          onChange={(e) => handleInputChange(field.id, e.target.value)}
                          placeholder={field.placeholder || '0'}
                          className="h-11 px-3.5 text-sm transition-all focus-visible:ring-2"
                          style={inputStyle}
                          data-dark={isDark ? "true" : "false"}
                        />
                      )}

                      {/* 4. Date Picker Input */}
                      {field.type === 'date' && (
                        <div className="space-y-1">
                          <Input
                            type="date"
                            value={fieldAnswer || ''}
                            onChange={(e) => handleInputChange(field.id, e.target.value)}
                            className="h-11 px-3.5 text-sm font-medium transition-all focus-visible:ring-2"
                            style={inputStyle}
                            data-dark={isDark ? "true" : "false"}
                          />
                          {field.placeholder && (
                            <p className="text-[11px] opacity-60 pl-1">{field.placeholder}</p>
                          )}
                        </div>
                      )}

                      {/* 5. Multi-line Textarea */}
                      {field.type === 'textarea' && (
                        <Textarea
                          rows={4}
                          value={fieldAnswer || ''}
                          onChange={(e) => handleInputChange(field.id, e.target.value)}
                          placeholder={field.placeholder || 'Write your detailed response here...'}
                          className="p-3.5 text-sm leading-relaxed transition-all focus-visible:ring-2"
                          style={inputStyle}
                          data-dark={isDark ? "true" : "false"}
                        />
                      )}

                      {/* 6. Dropdown Select */}
                      {field.type === 'select' && (
                        <Select
                          value={fieldAnswer || ''}
                          onChange={(e) => handleInputChange(field.id, e.target.value)}
                          className="h-11 px-3.5 text-sm font-medium transition-all focus-visible:ring-2 cursor-pointer"
                          style={inputStyle}
                          data-dark={isDark ? "true" : "false"}
                        >
                          <option
                            value=""
                            style={{
                              backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                              color: isDark ? '#F8FAFC' : '#0F172A',
                            }}
                          >
                            -- Choose an option --
                          </option>
                          {Array.isArray(field.options) &&
                            field.options.map((opt, optIdx) => (
                              <option
                                key={optIdx}
                                value={opt}
                                style={{
                                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                  color: isDark ? '#F8FAFC' : '#0F172A',
                                }}
                              >
                                {opt}
                              </option>
                            ))}
                        </Select>
                      )}

                      {/* 7. Radio Choice Cards */}
                      {field.type === 'radio' && (
                        <div className="space-y-2.5 pt-1">
                          {Array.isArray(field.options) &&
                            field.options.map((opt, optIdx) => {
                              const isSelected = fieldAnswer === opt;
                              return (
                                <label
                                  key={optIdx}
                                  className="flex items-center justify-between p-3.5 border cursor-pointer transition-all text-sm font-medium group"
                                  style={{
                                    borderRadius: currentRadius,
                                    backgroundColor: isSelected
                                      ? (isDark ? `${theme.primaryColor}25` : `${theme.primaryColor}14`)
                                      : isDark
                                      ? 'rgba(255, 255, 255, 0.05)'
                                      : 'rgba(255, 255, 255, 0.85)',
                                    borderColor: isSelected
                                      ? theme.primaryColor
                                      : isDark
                                      ? 'rgba(255, 255, 255, 0.14)'
                                      : 'rgba(0, 0, 0, 0.12)',
                                    color: isDark ? '#F8FAFC' : (theme.textColor || '#0F172A'),
                                  }}
                                >
                                  <div className="flex items-center space-x-3">
                                    <span
                                      className="w-4 h-4 rounded-full border flex items-center justify-center transition-all shrink-0"
                                      style={{
                                        borderColor: isSelected ? theme.primaryColor : isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.25)',
                                        backgroundColor: isSelected ? theme.primaryColor : 'transparent',
                                      }}
                                    >
                                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                    </span>
                                    <span>{opt}</span>
                                  </div>
                                  <input
                                    type="radio"
                                    name={`preview-field-${field.id}`}
                                    value={opt}
                                    checked={isSelected}
                                    onChange={() => handleInputChange(field.id, opt)}
                                    className="sr-only"
                                  />
                                </label>
                              );
                            })}
                        </div>
                      )}

                      {/* 8. Checkboxes Multi-select Cards */}
                      {field.type === 'checkbox' && (
                        <div className="space-y-2.5 pt-1">
                          {Array.isArray(field.options) &&
                            field.options.map((opt, optIdx) => {
                              const currentSelected = Array.isArray(fieldAnswer) ? fieldAnswer : [];
                              const isChecked = currentSelected.includes(opt);
                              return (
                                <label
                                  key={optIdx}
                                  className="flex items-center justify-between p-3.5 border cursor-pointer transition-all text-sm font-medium group"
                                  style={{
                                    borderRadius: currentRadius,
                                    backgroundColor: isChecked
                                      ? (isDark ? `${theme.primaryColor}25` : `${theme.primaryColor}14`)
                                      : isDark
                                      ? 'rgba(255, 255, 255, 0.05)'
                                      : 'rgba(255, 255, 255, 0.85)',
                                    borderColor: isChecked
                                      ? theme.primaryColor
                                      : isDark
                                      ? 'rgba(255, 255, 255, 0.14)'
                                      : 'rgba(0, 0, 0, 0.12)',
                                    color: isDark ? '#F8FAFC' : (theme.textColor || '#0F172A'),
                                  }}
                                >
                                  <div className="flex items-center space-x-3">
                                    <span
                                      className="w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0"
                                      style={{
                                        borderColor: isChecked ? theme.primaryColor : isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.25)',
                                        backgroundColor: isChecked ? theme.primaryColor : 'transparent',
                                      }}
                                    >
                                      {isChecked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                                    </span>
                                    <span>{opt}</span>
                                  </div>
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => handleCheckboxToggle(field.id, opt)}
                                    className="sr-only"
                                  />
                                </label>
                              );
                            })}
                        </div>
                      )}

                      {/* 9. File & Image Upload Area */}
                      {field.type === 'file' && (
                        <div className="space-y-3">
                          <div
                            className="border-2 border-dashed p-6 text-center transition-all flex flex-col items-center justify-center"
                            style={{
                              borderRadius: currentRadius,
                              borderColor: `${theme.primaryColor}40`,
                              backgroundColor: `${theme.primaryColor}06`,
                            }}
                          >
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center mb-2 shadow-2xs"
                              style={{
                                backgroundColor: `${theme.primaryColor}18`,
                                color: theme.primaryColor,
                              }}
                            >
                              <FileUp className="w-5 h-5" />
                            </div>
                            <p className="text-sm font-bold">
                              Choose an image or document to upload
                            </p>
                            <p className="text-xs opacity-75 mt-1 mb-3">
                              Accepted formats:{' '}
                              {allowedExts.length > 0 ? (
                                <span className="font-semibold">
                                  {allowedExts.map((e) => `.${String(e).toLowerCase().replace(/^\./, '')}`).join(', ')}
                                </span>
                              ) : (
                                'Any format'
                              )}{' '}
                              • Max limit: <strong>{maxMB} MB</strong>
                            </p>

                            <label className="cursor-pointer">
                              <span
                                className="inline-flex items-center justify-center text-xs font-semibold h-9 px-4 py-2 border shadow-xs transition"
                                style={{
                                  backgroundColor: theme.cardColor,
                                  border: `1px solid ${theme.textColor}30`,
                                  color: theme.textColor,
                                  borderRadius: currentRadius,
                                }}
                              >
                                Browse Files
                              </span>
                              <input
                                type="file"
                                className="hidden"
                                accept={allowedExts.map((e) => `.${e.toLowerCase()}`).join(',')}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleFileSelect(field.id, file, maxMB, allowedExts);
                                }}
                              />
                            </label>
                          </div>

                          {fieldAnswer && (
                            <div
                              className="p-3 border rounded-xl flex items-center justify-between"
                              style={{
                                backgroundColor: `${theme.primaryColor}10`,
                                borderColor: `${theme.primaryColor}30`,
                                borderRadius: currentRadius,
                              }}
                            >
                              <div className="flex items-center space-x-3 min-w-0">
                                {fieldAnswer.isImage && fieldAnswer.url ? (
                                  <img
                                    src={fieldAnswer.url}
                                    alt={fieldAnswer.fileName}
                                    className="w-12 h-12 object-cover rounded-lg border bg-white shrink-0"
                                  />
                                ) : (
                                  <div
                                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                                    style={{
                                      backgroundColor: `${theme.primaryColor}20`,
                                      color: theme.primaryColor,
                                    }}
                                  >
                                    <FileText className="w-4 h-4" />
                                  </div>
                                )}
                                <div className="min-w-0 text-xs">
                                  <p className="font-bold truncate">{fieldAnswer.fileName || fieldAnswer}</p>
                                  {fieldAnswer.size && (
                                    <p className="opacity-60 text-[10px]">
                                      {(fieldAnswer.size / 1024).toFixed(1)} KB
                                    </p>
                                  )}
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleInputChange(field.id, '')}
                                className="text-red-500 hover:bg-red-50 h-7 px-2 text-xs"
                              >
                                <X className="w-3.5 h-3.5 mr-1" />
                                Remove
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {hasError && (
                      <p className="mt-2.5 text-xs font-semibold text-red-600 flex items-center gap-1.5 animate-in fade-in">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{hasError}</span>
                      </p>
                    )}
                  </div>
                );
              })}

              {/* ADD NEW FIELD CARD (ONLY IN EDIT MODE) */}
              {viewMode === 'edit' && (
                <button
                  type="button"
                  onClick={openAddFieldModal}
                  className="w-full p-4 rounded-xl border-2 border-dashed transition-all flex items-center justify-center gap-2 group font-bold text-sm shadow-2xs hover:shadow-xs active:scale-[0.99] cursor-pointer"
                  style={{
                    borderColor: `${theme.primaryColor}50`,
                    color: theme.primaryColor,
                    backgroundColor: `${theme.primaryColor}08`,
                    borderRadius: currentRadius,
                  }}
                >
                  <Plus className="w-4 h-4 transition-transform group-hover:scale-110" />
                  <span>Add New Field to Form</span>
                </button>
              )}

              {/* ACTION FOOTER CARD */}
              <div
                className={`border p-5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${getShadowClass()}`}
                style={{
                  ...cardStyle,
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                }}
              >
                <div>
                  <p className="text-xs opacity-80 font-semibold">
                    Theme: <strong className="capitalize">{currentPreset}</strong> • Font:{' '}
                    {theme.fontFamily.split(',')[0].replace(/['"]/g, '')}
                  </p>
                  <p className="text-[11px] opacity-60 mt-0.5">
                    {viewMode === 'edit'
                      ? 'Editing form configuration live. Click Save Changes to store.'
                      : 'Testing validation rules & visual layout without saving responses.'}
                  </p>
                </div>

                {viewMode === 'edit' ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setViewMode('preview')}
                      className="h-10 text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      Switch to Preview
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveChanges}
                      disabled={savingForm || !hasFormChanges}
                      className={`h-10 px-5 text-xs font-bold transition-colors duration-micro flex items-center gap-1.5 ${
                        hasFormChanges
                          ? 'bg-[#4F46E5] hover:bg-[#4338CA] text-white'
                          : 'bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0] cursor-not-allowed'
                      }`}
                    >
                      {savingForm ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Changes</span>
                          {hasFormChanges && (
                            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                          )}
                        </>
                      )}
                    </Button>
                  </div>
                ) : (
                  renderSubmitButton()
                )}
              </div>
            </form>
          </div>
        </main>

        {/* RIGHT: GOOGLE FORMS-STYLE THEME CUSTOMIZATION SIDEBAR */}
        {themeSidebarOpen && (
          <ThemeCustomizer
            theme={theme}
            setTheme={setTheme}
            onClose={() => setThemeSidebarOpen(false)}
            onReset={handleResetTheme}
            onSave={handleSaveTheme}
            saving={savingTheme}
            hasChanges={hasUnsavedChanges}
            saveStatus={saveStatus}
          />
        )}
      </div>

      {/* ======================================================== */}
      {/* DIALOG 1: EDIT FORM DETAILS (TITLE & DESCRIPTION)        */}
      {/* ======================================================== */}
      <Dialog open={editDetailsOpen} onOpenChange={setEditDetailsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#0F172A] font-semibold">
              <Pencil className="w-5 h-5 text-[#4F46E5]" />
              <span>Edit Form Information</span>
            </DialogTitle>
            <DialogDescription>
              Update the form title and general description displayed to respondents.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="preview-edit-title" className="text-xs font-semibold text-[#0F172A]">
                Form Title <span className="text-[#EF4444]">*</span>
              </Label>
              <Input
                id="preview-edit-title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Enter form title..."
                className="h-10 text-sm rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="preview-edit-desc" className="text-xs font-semibold text-[#0F172A]">
                Form Description (Optional)
              </Label>
              <Textarea
                id="preview-edit-desc"
                rows={3}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Provide instructions or context for respondents..."
                className="text-sm rounded-xl"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditDetailsOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="brand"
              size="sm"
              onClick={handleApplyFormDetails}
              className="font-semibold"
            >
              Apply Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ======================================================== */}
      {/* DIALOG 2: FIELD CONFIGURATION (ADD / EDIT FIELD)         */}
      {/* ======================================================== */}
      <Dialog open={fieldModalOpen} onOpenChange={setFieldModalOpen}>
        <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto cf-scrollbar">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#0F172A] font-semibold">
              {editingField ? (
                <>
                  <Edit className="w-5 h-5 text-[#4F46E5]" />
                  <span>Edit Question Field</span>
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5 text-[#4F46E5]" />
                  <span>Add New Question Field</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              Configure the question label, input type, required rule, and options.
            </DialogDescription>
          </DialogHeader>

          {modalFieldError && (
            <div className="p-3 bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{modalFieldError}</span>
            </div>
          )}

          <div className="space-y-4 py-2">
            {/* Field Label */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#0F172A]">
                Question Label <span className="text-[#EF4444]">*</span>
              </Label>
              <Input
                value={fieldLabel}
                onChange={(e) => setFieldLabel(e.target.value)}
                placeholder="e.g. Full Legal Name or Upload Resume"
                className="h-10 text-sm rounded-xl"
              />
            </div>

            {/* Label Icon & Live Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
                  <span>Question Icon</span>
                  {(() => {
                    const IconComp = getFieldIconComponent({
                      label: fieldLabel,
                      type: fieldType,
                      options: { icon: fieldCustomIcon },
                    });
                    if (!IconComp) return <span className="text-[10px] text-[#64748B] font-normal">(No icon)</span>;
                    return (
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#4F46E5]/12 text-[#4F46E5] border border-[#4F46E5]/25">
                        <IconComp className="w-3.5 h-3.5" />
                      </span>
                    );
                  })()}
                </Label>
                <span className="text-[10px] text-[#64748B]">Auto-detects from label</span>
              </div>
              <Select
                value={fieldCustomIcon}
                onChange={(e) => setFieldCustomIcon(e.target.value)}
                className="h-10 text-xs rounded-xl"
              >
                {AVAILABLE_FIELD_ICONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </div>

            {/* Field Input Type Grid */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-[#0F172A]">Input Type</Label>
                <span className="text-[11px] text-[#4F46E5] font-semibold">
                  {SUPPORTED_FIELD_TYPES.find((t) => t.value === fieldType)?.label}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-0.5">
                {SUPPORTED_FIELD_TYPES.map((t) => {
                  const Icon = t.icon;
                  const isSelected = fieldType === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setFieldType(t.value)}
                      className={`p-2.5 rounded-xl border text-left transition-colors duration-micro flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'border-[#4F46E5] bg-[#4F46E5]/12 text-[#0F172A]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1.5">
                        <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#4F46E5]' : 'text-[#64748B]'}`} />
                        {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-[#4F46E5]" />}
                      </div>
                      <span className="text-[11px] font-semibold leading-snug block text-[#0F172A]">
                        {t.label}
                      </span>
                      <span className="text-[10px] text-[#64748B] block leading-tight mt-0.5">
                        {t.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Placeholder (for non-choice & non-file) */}
            {!CHOICE_TYPES.includes(fieldType) && fieldType !== 'file' && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0F172A]">
                  {fieldType === 'date' ? 'Help Text / Description (Optional)' : 'Placeholder (Optional)'}
                </Label>
                <Input
                  value={fieldPlaceholder}
                  onChange={(e) => setFieldPlaceholder(e.target.value)}
                  placeholder={
                    fieldType === 'date'
                      ? 'e.g. Choose your date of birth'
                      : fieldType === 'pan'
                      ? 'e.g. ABCDE1234F'
                      : fieldType === 'aadhaar'
                      ? 'e.g. 2345 6789 0123'
                      : 'e.g. Enter response...'
                  }
                  className="h-10 text-sm rounded-xl"
                />
              </div>
            )}

            {/* Choice Options Manager (select, radio, checkbox) */}
            {CHOICE_TYPES.includes(fieldType) && (
              <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-[#0F172A]">Options / Choices</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setFieldOptions([...fieldOptions, `Option ${fieldOptions.length + 1}`])}
                    className="h-8 text-xs text-[#4F46E5] hover:text-[#4338CA] hover:bg-[#4F46E5]/10 px-2.5 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Option
                  </Button>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {fieldOptions.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        value={opt}
                        onChange={(e) => {
                          const updated = [...fieldOptions];
                          updated[i] = e.target.value;
                          setFieldOptions(updated);
                        }}
                        className="h-9 text-xs rounded-xl flex-1"
                        placeholder={`Option ${i + 1}`}
                      />
                      {fieldOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setFieldOptions(fieldOptions.filter((_, idx) => idx !== i))}
                          className="p-2 text-[#64748B] hover:text-[#EF4444] rounded-lg hover:bg-[#EF4444]/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* File Upload Configuration */}
            {fieldType === 'file' && (
              <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                <Label className="text-xs font-semibold text-[#0F172A] block">Allowed Extensions</Label>
                <div className="grid grid-cols-3 gap-2">
                  {AVAILABLE_EXTENSIONS.map((ext) => {
                    const isChecked = fieldAllowedExtensions.includes(ext);
                    return (
                      <label
                        key={ext}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer transition-colors duration-micro ${
                          isChecked
                            ? 'border-[#4F46E5] bg-[#4F46E5]/12 font-semibold text-[#0F172A]'
                            : 'border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#64748B]'
                        }`}
                      >
                        <Checkbox
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              if (fieldAllowedExtensions.length === 1) return;
                              setFieldAllowedExtensions(fieldAllowedExtensions.filter((e) => e !== ext));
                            } else {
                              setFieldAllowedExtensions([...fieldAllowedExtensions, ext]);
                            }
                          }}
                        />
                        <span>.{ext.toLowerCase()}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="space-y-1.5 pt-1">
                  <Label className="text-xs font-semibold text-[#0F172A]">Max File Size (MB)</Label>
                  <div className="flex gap-2">
                    {PRESET_FILE_SIZES.map((mb) => (
                      <button
                        key={mb}
                        type="button"
                        onClick={() => setFieldMaxFileSizeMB(mb)}
                        className={`flex-1 py-2 rounded-xl text-xs font-mono font-semibold border transition-colors duration-micro cursor-pointer ${
                          fieldMaxFileSizeMB === mb
                            ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                            : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        {mb} MB
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Required Question Toggle */}
            <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
              <div>
                <Label className="text-xs font-semibold text-[#0F172A] block">Required Question</Label>
                <p className="text-[11px] text-[#64748B]">Respondents cannot submit without answering</p>
              </div>
              <Checkbox
                checked={fieldRequired}
                onChange={() => setFieldRequired(!fieldRequired)}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFieldModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="brand"
              size="sm"
              onClick={handleApplyFieldModal}
              className="font-semibold"
            >
              {editingField ? 'Apply Changes' : 'Add Field'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ======================================================== */}
      {/* DIALOG 3: DELETE FIELD CONFIRMATION DIALOG               */}
      {/* ======================================================== */}
      <Dialog open={Boolean(fieldToDelete)} onOpenChange={(open) => !open && setFieldToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-rose-600 flex items-center gap-2 font-bold">
              <Trash2 className="w-5 h-5" />
              <span>Delete Field</span>
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm leading-relaxed">
              Are you sure you want to remove <strong className="text-[#0F172A] font-bold">"{fieldToDelete?.label}"</strong>?
              This question will be deleted when you click Save Changes.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFieldToDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={handleConfirmDeleteField}
            >
              Delete Field
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ======================================================== */}
      {/* DIALOG 4: PUBLISH SUCCESS / PUBLIC URL DIALOG            */}
      {/* ======================================================== */}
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
            <Label htmlFor="preview-published-url" className="text-xs font-semibold">
              Public Form URL
            </Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                id="preview-published-url"
                readOnly
                value={getPublicFormUrl(form)}
                onFocus={(e) => e.target.select()}
                className="font-mono text-xs flex-1 min-w-0"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyPublicLink}
                className="shrink-0 h-10 px-3.5 text-xs font-semibold"
              >
                {copiedPublicLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5 text-[#10B981]" />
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
  );
};

export default FormPreview;
