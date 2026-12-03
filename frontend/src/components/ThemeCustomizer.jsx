import React, { useRef } from 'react';
import {
  Palette,
  X,
  RotateCcw,
  Image as ImageIcon,
  UploadCloud,
  Trash2,
  Type,
  Sparkles,
  Layers,
  Check,
  ChevronRight,
  Sliders,
  

  Save,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  THEME_PRESETS,
  DEFAULT_THEME,
  FONT_FAMILIES,
  HEADER_FONT_SIZES,
  QUESTION_FONT_SIZES,
  DESCRIPTION_FONT_SIZES,
  CARD_RADII,
  CARD_SHADOWS,
  BUTTON_STYLES,
  QUICK_COLOR_PALETTES,
} from '../lib/themePresets';

const ThemeCustomizer = ({
  theme,
  setTheme,
  onClose,
  onReset,
  onSave,
  saving = false,
  hasChanges = false,
  saveStatus = null,
}) => {
  const fileInputRef = useRef(null);

  // Apply a preset
  const handleSelectPreset = (preset) => {
    setTheme((prev) => ({
      ...prev,
      preset: preset.preset,
      primaryColor: preset.primaryColor,
      backgroundColor: preset.backgroundColor,
      cardColor: preset.cardColor,
      textColor: preset.textColor,
      fontFamily: preset.fontFamily,
      headerFontSize: preset.headerFontSize,
      questionFontSize: preset.questionFontSize,
      descriptionFontSize: preset.descriptionFontSize,
      cardRadius: preset.cardRadius,
      cardShadow: preset.cardShadow,
      buttonStyle: preset.buttonStyle,
      headerImage: prev.headerImage || null,
    }));
  };

  // Handle local header image selection
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WEBP, etc.).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('Image file is too large (max 10MB).');
      return;
    }

    const localUrl = URL.createObjectURL(file);
    setTheme((prev) => ({
      ...prev,
      headerImage: {
        url: localUrl,
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(2),
      },
      preset: 'custom',
    }));
  };

  // Remove header image
  const handleRemoveImage = () => {
    if (theme.headerImage?.url) {
      URL.revokeObjectURL(theme.headerImage.url);
    }
    setTheme((prev) => ({
      ...prev,
      headerImage: null,
      preset: 'custom',
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Generic theme updater
  const updateTheme = (key, value) => {
    setTheme((prev) => ({
      ...prev,
      [key]: value,
      preset: 'custom', // Mark as custom when manual override occurs
    }));
  };

  const activePreset = theme.preset || theme.activePreset;
  const currentRadius = theme.cardRadius || theme.borderRadius;
  const currentShadow = theme.cardShadow || theme.shadow;

  return (
    <>
      {/* Mobile & Tablet Drawer Backdrop (< 1024px) */}
      <div
        className="fixed inset-0 bg-[#14213D]/50 backdrop-blur-sm z-40 lg:hidden animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fixed inset-y-0 right-0 top-0 z-50 w-full sm:w-96 h-dvh bg-white lg:relative lg:inset-auto lg:w-96 lg:h-full lg:z-auto flex flex-col shadow-2xl lg:shadow-none border-l border-[#E3E7F0] min-h-0 shrink-0 transition-all">
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-[#E3E7F0] flex items-center justify-between bg-[#F5F6FA] shrink-0">
        <div className="flex items-center space-x-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#635BDB] to-[#20B8C5] text-white flex items-center justify-center shadow-sm">
            <Palette className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-[#172033] leading-none">
              Theme Customizer
            </h3>
            <p className="text-[11px] text-[#68738A] mt-1">
              Customize appearance &amp; preview live
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-9 text-xs text-[#68738A] hover:text-[#635BDB] px-2.5"
            title="Reset to default theme"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Reset
          </Button>
          {onClose && (
            <button
              onClick={onClose}
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl text-[#68738A] hover:text-[#172033] hover:bg-[#EEEAFE] transition cursor-pointer"
              aria-label="Close theme sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Customization Controls */}
      <div className="flex-1 min-h-0 overflow-y-auto cf-scrollbar p-4 sm:p-5 space-y-6 text-xs">
        {/* SECTION A: THEME PRESETS */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="font-bold text-[#172033] text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#635BDB]" />
              Theme Presets
            </Label>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EEEAFE] text-[#4B42B8]">
              8 Curated Styles
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {THEME_PRESETS.map((preset) => {
              const isSelected = activePreset === preset.preset;
              return (
                <button
                  key={preset.preset}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`group relative text-left p-2.5 rounded-xl border transition-all text-xs cursor-pointer ${
                    isSelected
                      ? 'border-[#635BDB] ring-2 ring-[#635BDB]/20 bg-[#EEEAFE]/75 shadow-sm'
                      : 'border-[#E3E7F0] hover:border-[#635BDB]/50 hover:bg-[#F5F6FA] bg-white'
                  }`}
                >
                  {/* Swatch Preview Bar */}
                  <div
                    className="h-10 w-full rounded-lg mb-2 p-1.5 border border-black/5 flex items-end justify-between shadow-2xs overflow-hidden relative"
                    style={{ backgroundColor: preset.swatch.bg }}
                  >
                    <div
                      className="w-10 h-5 rounded border border-black/10 shadow-2xs flex items-center justify-center"
                      style={{ backgroundColor: preset.swatch.card }}
                    >
                      <div
                        className="w-4 h-1.5 rounded-full"
                        style={{ backgroundColor: preset.swatch.accent }}
                      />
                    </div>
                    <div
                      className="h-2.5 w-2.5 rounded-full shadow-2xs"
                      style={{ backgroundColor: preset.swatch.accent }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[#172033]">{preset.name}</span>
                    {isSelected && (
                      <span className="h-4 w-4 rounded-full bg-[#635BDB] text-white flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#68738A] line-clamp-1 mt-0.5">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION B: HEADER IMAGE BANNER */}
        <section className="space-y-3 pt-4 border-t border-[#E3E7F0]">
          <div className="flex items-center justify-between">
            <Label className="font-bold text-[#172033] text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <ImageIcon className="w-3.5 h-3.5 text-[#635BDB]" />
              Header Image
            </Label>
            {theme.headerImage && (
              <Badge variant="success" className="text-[10px] py-0 px-2">
                Uploaded
              </Badge>
            )}
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            accept="image/*"
            className="hidden"
          />

          {theme.headerImage ? (
            <div className="space-y-2.5">
              <div className="relative rounded-xl overflow-hidden border border-[#E3E7F0] bg-[#F5F6FA] group shadow-xs">
                <img
                  src={theme.headerImage.url}
                  alt="Header Banner Preview"
                  className="w-full h-24 object-cover"
                />
                <div className="absolute inset-0 bg-[#14213D]/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 text-xs bg-white/95 hover:bg-white text-[#172033]"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Change
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    className="h-7 text-xs"
                    onClick={handleRemoveImage}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#68738A] px-1">
                <span className="truncate max-w-[180px]">{theme.headerImage.name}</span>
                <span>{theme.headerImage.size} MB</span>
              </div>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#DDD5FA] hover:border-[#635BDB] rounded-xl p-4 text-center cursor-pointer transition-colors bg-[#F5F6FA] hover:bg-[#EEEAFE]/70 group"
            >
              <UploadCloud className="h-6 w-6 text-[#68738A] group-hover:text-[#635BDB] mx-auto mb-1.5 transition-colors" />
              <p className="font-semibold text-[#172033] text-xs">
                Choose header banner image
              </p>
              <p className="text-[10px] text-[#68738A] mt-0.5">
                PNG, JPG, WEBP up to 10MB (Local preview)
              </p>
            </div>
          )}
        </section>

        {/* SECTION C: COLORS */}
        <section className="space-y-3.5 pt-4 border-t border-[#E3E7F0]">
          <div className="flex items-center justify-between">
            <Label className="font-bold text-[#172033] text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <Sliders className="w-3.5 h-3.5 text-[#635BDB]" />
              Colors
            </Label>
            <span className="text-[10px] text-[#68738A]">Hex &amp; Palettes</span>
          </div>

          {/* Quick Color Palette Shortcuts for Primary */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-[#68738A] block">
              Quick Theme Palettes
            </span>
            <div className="flex flex-wrap gap-2">
              {QUICK_COLOR_PALETTES.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => updateTheme('primaryColor', color)}
                  className={`w-6 h-6 rounded-full border border-black/15 transition-transform cursor-pointer ${
                    theme.primaryColor === color ? 'scale-125 ring-2 ring-[#635BDB]/60 shadow-xs' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                  title={`Select ${color}`}
                />
              ))}
            </div>
          </div>

          {/* Color 1: Primary Accent */}
          <div className="flex items-center justify-between bg-[#F5F6FA] p-2.5 rounded-xl border border-[#E3E7F0]">
            <div>
              <p className="font-semibold text-[#172033] text-xs">Theme / Primary Color</p>
              <p className="text-[10px] text-[#68738A]">Buttons, focus rings &amp; accents</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-mono text-[#172033] uppercase">
                {theme.primaryColor}
              </span>
              <input
                type="color"
                value={theme.primaryColor}
                onChange={(e) => updateTheme('primaryColor', e.target.value)}
                className="w-7 h-7 rounded-lg border border-[#E3E7F0] cursor-pointer p-0 bg-transparent"
              />
            </div>
          </div>

          {/* Color 2: Background Canvas */}
          <div className="flex items-center justify-between bg-[#F5F6FA] p-2.5 rounded-xl border border-[#E3E7F0]">
            <div>
              <p className="font-semibold text-[#172033] text-xs">Background Color</p>
              <p className="text-[10px] text-[#68738A]">Page canvas behind form</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-mono text-[#172033] uppercase">
                {theme.backgroundColor}
              </span>
              <input
                type="color"
                value={theme.backgroundColor}
                onChange={(e) => updateTheme('backgroundColor', e.target.value)}
                className="w-7 h-7 rounded-lg border border-[#E3E7F0] cursor-pointer p-0 bg-transparent"
              />
            </div>
          </div>

          {/* Color 3: Form Card Surface */}
          <div className="flex items-center justify-between bg-[#F5F6FA] p-2.5 rounded-xl border border-[#E3E7F0]">
            <div>
              <p className="font-semibold text-[#172033] text-xs">Form Card Color</p>
              <p className="text-[10px] text-[#68738A]">Surface of questions card</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-mono text-[#172033] uppercase">
                {theme.cardColor}
              </span>
              <input
                type="color"
                value={theme.cardColor}
                onChange={(e) => updateTheme('cardColor', e.target.value)}
                className="w-7 h-7 rounded-lg border border-[#E3E7F0] cursor-pointer p-0 bg-transparent"
              />
            </div>
          </div>

          {/* Color 4: Text Color */}
          <div className="flex items-center justify-between bg-[#F5F6FA] p-2.5 rounded-xl border border-[#E3E7F0]">
            <div>
              <p className="font-semibold text-[#172033] text-xs">Text &amp; Heading Color</p>
              <p className="text-[10px] text-[#68738A]">Question labels &amp; headings</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-mono text-[#172033] uppercase">
                {theme.textColor}
              </span>
              <input
                type="color"
                value={theme.textColor}
                onChange={(e) => updateTheme('textColor', e.target.value)}
                className="w-7 h-7 rounded-lg border border-[#E3E7F0] cursor-pointer p-0 bg-transparent"
              />
            </div>
          </div>
        </section>

        {/* SECTION D: TYPOGRAPHY */}
        <section className="space-y-3.5 pt-4 border-t border-[#E3E7F0]">
          <div className="flex items-center justify-between">
            <Label className="font-bold text-[#172033] text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <Type className="w-3.5 h-3.5 text-[#20B8C5]" />
              Typography
            </Label>
          </div>

          {/* Font Family Selection */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold text-[#172033]">Font Family</Label>
            <select
              value={theme.fontFamily}
              onChange={(e) => updateTheme('fontFamily', e.target.value)}
              className="w-full h-10 rounded-xl border border-[#E3E7F0] bg-[#F5F6FA] px-3 text-xs text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20 focus:border-[#635BDB] font-medium cursor-pointer"
            >
              {FONT_FAMILIES.map((font) => (
                <option key={font.value} value={font.value}>
                  {font.label}
                </option>
              ))}
            </select>
          </div>

          {/* Header Font Size */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-semibold text-[#172033]">Header Size</Label>
              <span className="text-[10px] font-mono text-[#68738A]">{theme.headerFontSize}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {HEADER_FONT_SIZES.map((size) => (
                <button
                  key={size.value}
                  type="button"
                  onClick={() => updateTheme('headerFontSize', size.value)}
                  className={`py-1.5 rounded-lg border text-center transition font-semibold text-[11px] cursor-pointer ${
                    theme.headerFontSize === size.value
                      ? 'border-[#635BDB] bg-[#EEEAFE] text-[#4B42B8] ring-1 ring-[#635BDB]'
                      : 'border-[#E3E7F0] bg-white hover:bg-[#F5F6FA] text-[#172033]'
                  }`}
                >
                  {size.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Question Font Size */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-semibold text-[#172033]">Question Size</Label>
              <span className="text-[10px] font-mono text-[#68738A]">{theme.questionFontSize}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {QUESTION_FONT_SIZES.map((size) => (
                <button
                  key={size.value}
                  type="button"
                  onClick={() => updateTheme('questionFontSize', size.value)}
                  className={`py-1.5 rounded-lg border text-center transition font-semibold text-[11px] cursor-pointer ${
                    theme.questionFontSize === size.value
                      ? 'border-[#635BDB] bg-[#EEEAFE] text-[#4B42B8] ring-1 ring-[#635BDB]'
                      : 'border-[#E3E7F0] bg-white hover:bg-[#F5F6FA] text-[#172033]'
                  }`}
                >
                  {size.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Description Font Size */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-semibold text-[#172033]">Description Size</Label>
              <span className="text-[10px] font-mono text-[#68738A]">{theme.descriptionFontSize}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {DESCRIPTION_FONT_SIZES.map((size) => (
                <button
                  key={size.value}
                  type="button"
                  onClick={() => updateTheme('descriptionFontSize', size.value)}
                  className={`py-1.5 rounded-lg border text-center transition font-semibold text-[11px] cursor-pointer ${
                    theme.descriptionFontSize === size.value
                      ? 'border-[#635BDB] bg-[#EEEAFE] text-[#4B42B8] ring-1 ring-[#635BDB]'
                      : 'border-[#E3E7F0] bg-white hover:bg-[#F5F6FA] text-[#172033]'
                  }`}
                >
                  {size.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION E: FORM APPEARANCE */}
        <section className="space-y-3.5 pt-4 border-t border-[#E3E7F0] pb-2">
          <div className="flex items-center justify-between">
            <Label className="font-bold text-[#172033] text-xs flex items-center gap-1.5 uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-[#635BDB]" />
              Form Appearance
            </Label>
          </div>

          {/* Card Corner Radius */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold text-[#172033]">Card Corner Radius</Label>
            <div className="grid grid-cols-4 gap-1.5">
              {CARD_RADII.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => updateTheme('cardRadius', r.value)}
                  className={`py-1.5 rounded-lg border text-center transition font-semibold text-[11px] cursor-pointer ${
                    currentRadius === r.value
                      ? 'border-[#635BDB] bg-[#EEEAFE] text-[#4B42B8] ring-1 ring-[#635BDB]'
                      : 'border-[#E3E7F0] bg-white hover:bg-[#F5F6FA] text-[#172033]'
                  }`}
                >
                  {r.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Card Shadow */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold text-[#172033]">Card Shadow</Label>
            <div className="grid grid-cols-4 gap-1.5">
              {CARD_SHADOWS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => updateTheme('cardShadow', s.value)}
                  className={`py-1.5 rounded-lg border text-center transition font-semibold text-[11px] cursor-pointer ${
                    currentShadow === s.value
                      ? 'border-[#635BDB] bg-[#EEEAFE] text-[#4B42B8] ring-1 ring-[#635BDB]'
                      : 'border-[#E3E7F0] bg-white hover:bg-[#F5F6FA] text-[#172033]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button Style */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold text-[#172033]">Submit Button Style</Label>
            <div className="grid grid-cols-2 gap-2">
              {BUTTON_STYLES.map((btn) => (
                <button
                  key={btn.value}
                  type="button"
                  onClick={() => updateTheme('buttonStyle', btn.value)}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    theme.buttonStyle === btn.value
                      ? 'border-[#635BDB] bg-[#EEEAFE] ring-1 ring-[#635BDB] shadow-2xs'
                      : 'border-[#E3E7F0] bg-white hover:bg-[#F5F6FA]'
                  }`}
                >
                  <p className="font-bold text-xs text-[#172033]">{btn.label}</p>
                  <p className="text-[10px] text-[#68738A] mt-0.5">{btn.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Save Action Bar at the Bottom */}
      {onSave && (
        <div className="p-4 border-t border-[#E3E7F0] bg-[#F5F6FA] shrink-0 space-y-2">
          {saveStatus && (
            <div
              className={`p-2 rounded-lg text-xs flex items-center gap-1.5 animate-in fade-in ${
                saveStatus.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {saveStatus.type === 'success' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              )}
              <span className="truncate">{saveStatus.message}</span>
            </div>
          )}

          <Button
            type="button"
            onClick={onSave}
            disabled={saving || !hasChanges}
            className={`w-full h-10 font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-2 ${
              hasChanges
                ? 'bg-[#635BDB] hover:bg-[#5249CC] text-white'
                : 'bg-[#EEEAFE] text-[#68738A] border border-[#E3E7F0] cursor-not-allowed hover:bg-[#EEEAFE]'
            }`}
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving Theme...</span>
              </>
            ) : hasChanges ? (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Theme</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 text-[#16A36A]" />
                <span>Theme Saved</span>
              </>
            )}
          </Button>
        </div>
      )}
    </aside>
    </>
  );
};

export default ThemeCustomizer;
