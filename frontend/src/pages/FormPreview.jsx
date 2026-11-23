import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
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
} from 'lucide-react';
import ThemeCustomizer from '../components/ThemeCustomizer';
import { DEFAULT_THEME, sanitizeTheme, isThemeDark, isTextLight, isColorDark } from '../lib/themePresets';
import { getFieldIconComponent, AVAILABLE_FIELD_ICONS } from '../lib/fieldIcons';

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
  const [themeSidebarOpen, setThemeSidebarOpen] = useState(true);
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
      alert(`File size exceeds the limit of ${maxMB} MB.`);
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (Array.isArray(allowedExts) && allowedExts.length > 0) {
      const lowerExts = allowedExts.map((e) => e.toLowerCase());
      if (!lowerExts.includes(ext)) {
        alert(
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

      setTimeout(() => {
        setSaveStatus((prev) => (prev?.type === 'success' ? null : prev));
      }, 3500);
    } catch (err) {
      console.error('Error saving theme:', err);
      setSaveStatus({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save theme. Please try again.',
      });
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
      alert('Form title is required.');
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
      <div className="h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] bg-slate-50 flex flex-col justify-center items-center px-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-600">Loading form preview & theme...</p>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] bg-slate-50 flex flex-col justify-center items-center px-4">
        <Card className="max-w-md w-full p-8 text-center bg-white border-slate-200 shadow-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Error Loading Form</h2>
          <p className="text-sm text-slate-600 mb-6">{error || 'Form could not be found.'}</p>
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
    <div className="h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] w-full flex flex-col overflow-hidden bg-slate-100">
      {/* TOP CONTROL BAR */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0 z-20 shadow-2xs">
        <div className="flex items-center space-x-3">
          <Link
            to={`/forms/${formId}/builder`}
            className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-1 text-slate-500" />
            <span className="hidden sm:inline">Back to Studio</span>
          </Link>
          <div className="h-4 w-px bg-slate-200 hidden sm:block" />
          <div className="flex items-center space-x-2">
            <span className="font-bold text-xs sm:text-sm text-slate-900 truncate max-w-[140px] sm:max-w-xs">
              {form?.title}
            </span>
            <Badge
              variant={viewMode === 'edit' ? 'default' : 'outline'}
              className="text-[10px] hidden md:inline-flex py-0 px-2 font-semibold"
            >
              {viewMode === 'edit' ? 'Edit Mode' : 'Preview Mode'}
            </Badge>
          </div>
        </div>

        {/* Center: Mode Switcher & Device Simulation Switcher */}
        <div className="flex items-center space-x-2">
          {/* EDIT MODE / PREVIEW MODE SWITCHER */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                viewMode === 'preview'
                  ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                viewMode === 'edit'
                  ? 'bg-indigo-600 text-white shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Edit className="h-3.5 w-3.5" />
              <span>Edit Form</span>
              {hasFormChanges && (
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-pulse" />
              )}
            </button>
          </div>

          {/* Viewport Simulation Switcher */}
          <div className="hidden lg:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setViewportMode('desktop')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                viewportMode === 'desktop'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Desktop View"
            >
              <Monitor className="h-3.5 w-3.5" />
              <span className="text-[11px]">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewportMode('tablet')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                viewportMode === 'tablet'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Tablet View"
            >
              <Tablet className="h-3.5 w-3.5" />
              <span className="text-[11px]">Tablet</span>
            </button>
            <button
              type="button"
              onClick={() => setViewportMode('mobile')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                viewportMode === 'mobile'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Mobile View"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="text-[11px]">Mobile</span>
            </button>
          </div>
        </div>

        {/* Right Actions: Form Save, Theme Save, Clear Answers, Theme Sidebar Toggle */}
        <div className="flex items-center space-x-2">
          {viewMode === 'edit' ? (
            <>
              {/* ADD FIELD BUTTON IN EDIT MODE */}
              <Button
                variant="outline"
                size="sm"
                onClick={openAddFieldModal}
                className="h-8 text-xs font-semibold bg-white border-slate-300 text-indigo-700 hover:bg-indigo-50 hidden sm:inline-flex"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Field
              </Button>

              {/* SAVE FORM CHANGES BUTTON */}
              <Button
                size="sm"
                onClick={handleSaveChanges}
                disabled={savingForm || !hasFormChanges}
                className={`h-8 font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 ${
                  hasFormChanges
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white ring-2 ring-indigo-500/20'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed hover:bg-slate-100'
                }`}
                title={hasFormChanges ? 'Save form details and field changes' : 'No unsaved field changes'}
              >
                {savingForm ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span className="hidden sm:inline">Saving...</span>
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
            </>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetAnswers}
              className="h-8 text-xs text-slate-500 hover:text-slate-900 hidden lg:inline-flex"
              title="Clear test inputs"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1 text-slate-400" />
              Clear Answers
            </Button>
          )}

          {/* SAVE THEME BUTTON */}
          <Button
            size="sm"
            onClick={handleSaveTheme}
            disabled={savingTheme || !hasUnsavedChanges}
            className={`h-8 font-semibold text-xs shadow-xs transition-all flex items-center gap-1.5 ${
              hasUnsavedChanges
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-500/20'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed hover:bg-slate-100'
            }`}
            title={hasUnsavedChanges ? 'Save customized theme to database' : 'Theme is up to date'}
          >
            {savingTheme ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span className="hidden sm:inline">Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Save Theme</span>
                {hasUnsavedChanges && (
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                )}
              </>
            )}
          </Button>

          {/* CUSTOMIZE THEME SIDEBAR TOGGLE */}
          <Button
            size="sm"
            onClick={() => setThemeSidebarOpen(!themeSidebarOpen)}
            className={`h-8 font-semibold text-xs shadow-xs transition-all flex items-center gap-1.5 ${
              themeSidebarOpen
                ? 'bg-indigo-600 text-white hover:bg-indigo-700 ring-2 ring-indigo-500/20'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-300'
            }`}
          >
            <Palette className="h-3.5 w-3.5 text-current" />
            <span className="hidden sm:inline">Customize</span>
            {currentPreset !== 'minimal' && (
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </Button>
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
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden relative">
        {/* LEFT / CENTER: SCROLLABLE CANVAS */}
        <main
          className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-10 transition-colors duration-200"
          style={{
            backgroundColor: theme.backgroundColor,
            fontFamily: theme.fontFamily,
          }}
        >
          <div
            className={`mx-auto transition-all duration-300 space-y-5 ${
              viewportMode === 'mobile'
                ? 'max-w-sm'
                : viewportMode === 'tablet'
                ? 'max-w-xl'
                : 'max-w-2xl'
            }`}
          >
            {/* EDIT MODE INFORMATIONAL BANNER */}
            {viewMode === 'edit' && (
              <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/80 text-indigo-900 text-xs flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse shrink-0" />
                  <span className="font-semibold">
                    Edit Mode active: Reorder, configure, or add questions directly in this preview.
                  </span>
                </div>
                {hasFormChanges && (
                  <Button
                    size="sm"
                    onClick={handleSaveChanges}
                    disabled={savingForm}
                    className="h-7 px-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 ml-2"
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
                            className="p-1 rounded-lg text-indigo-600 hover:text-indigo-800 hover:bg-white transition flex items-center gap-1 px-1.5 text-xs font-semibold"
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
                      className={`h-10 px-5 text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 ${
                        hasFormChanges
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white ring-2 ring-indigo-500/20'
                          : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed hover:bg-slate-100'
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
            <DialogTitle className="flex items-center gap-2 text-slate-900 font-bold">
              <Pencil className="w-5 h-5 text-indigo-600" />
              <span>Edit Form Information</span>
            </DialogTitle>
            <DialogDescription>
              Update the form title and general description displayed to respondents.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="preview-edit-title" className="text-xs font-semibold text-slate-800">
                Form Title <span className="text-red-500">*</span>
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
              <Label htmlFor="preview-edit-desc" className="text-xs font-semibold text-slate-800">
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
              size="sm"
              onClick={handleApplyFormDetails}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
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
        <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900 font-bold">
              {editingField ? (
                <>
                  <Edit className="w-5 h-5 text-indigo-600" />
                  <span>Edit Question Field</span>
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5 text-indigo-600" />
                  <span>Add New Question Field</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              Configure the question label, input type, required rule, and options.
            </DialogDescription>
          </DialogHeader>

          {modalFieldError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{modalFieldError}</span>
            </div>
          )}

          <div className="space-y-4 py-2">
            {/* Field Label */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-800">
                Question Label <span className="text-red-500">*</span>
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
                <Label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <span>Question Icon</span>
                  {(() => {
                    const IconComp = getFieldIconComponent({
                      label: fieldLabel,
                      type: fieldType,
                      options: { icon: fieldCustomIcon },
                    });
                    if (!IconComp) return <span className="text-[10px] text-slate-400 font-normal">(No icon)</span>;
                    return (
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-indigo-50 text-indigo-600">
                        <IconComp className="w-3.5 h-3.5" />
                      </span>
                    );
                  })()}
                </Label>
                <span className="text-[10px] text-slate-400">Auto-detects from label</span>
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
                <Label className="text-xs font-semibold text-slate-800">Input Type</Label>
                <span className="text-[11px] text-indigo-600 font-bold">
                  {SUPPORTED_FIELD_TYPES.find((t) => t.value === fieldType)?.label}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                {SUPPORTED_FIELD_TYPES.map((t) => {
                  const Icon = t.icon;
                  const isSelected = fieldType === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setFieldType(t.value)}
                      className={`p-2 rounded-xl border text-left transition flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/80 text-indigo-900 shadow-2xs ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                        {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />}
                      </div>
                      <span className="text-[11px] font-bold leading-tight block truncate">
                        {t.label}
                      </span>
                      <span className="text-[9px] text-slate-400 block truncate mt-0.5">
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
                <Label className="text-xs font-semibold text-slate-800">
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
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-slate-800">Options / Choices</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setFieldOptions([...fieldOptions, `Option ${fieldOptions.length + 1}`])}
                    className="h-7 text-xs text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-2 font-semibold"
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add Option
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
                          className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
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
              <div className="space-y-3 pt-1 border-t border-slate-100">
                <Label className="text-xs font-semibold text-slate-800 block">Allowed Extensions</Label>
                <div className="grid grid-cols-3 gap-2">
                  {AVAILABLE_EXTENSIONS.map((ext) => {
                    const isChecked = fieldAllowedExtensions.includes(ext);
                    return (
                      <label
                        key={ext}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer transition ${
                          isChecked
                            ? 'border-indigo-600 bg-indigo-50/60 font-semibold text-indigo-900'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-600'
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
                  <Label className="text-xs font-semibold text-slate-800">Max File Size (MB)</Label>
                  <div className="flex gap-2">
                    {PRESET_FILE_SIZES.map((mb) => (
                      <button
                        key={mb}
                        type="button"
                        onClick={() => setFieldMaxFileSizeMB(mb)}
                        className={`flex-1 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          fieldMaxFileSizeMB === mb
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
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
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <div>
                <Label className="text-xs font-semibold text-slate-800 block">Required Question</Label>
                <p className="text-[11px] text-slate-400">Respondents cannot submit without answering</p>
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
              size="sm"
              onClick={handleApplyFieldModal}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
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
              Are you sure you want to remove <strong className="text-slate-900 font-bold">"{fieldToDelete?.label}"</strong>?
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
    </div>
  );
};

export default FormPreview;
