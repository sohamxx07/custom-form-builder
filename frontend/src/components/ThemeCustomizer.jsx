import React, { useRef } from 'react';
import { useToast } from '../context/ToastContext';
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
  const { toast } = useToast();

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

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (PNG, JPG, WEBP, etc.).', 'Invalid File');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image file is too large (max 10MB).', 'File Too Large');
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

  const updateTheme = (key, value) => {
    setTheme((prev) => ({
      ...prev,
      [key]: value,
      preset: 'custom',
    }));
  };

  const activePreset = theme.preset || theme.activePreset;
  const currentRadius = theme.cardRadius || theme.borderRadius;
  const currentShadow = theme.cardShadow || theme.shadow;

  return (
    <>
      {/* Mobile & Tablet Drawer Backdrop (< 1024px) */}
      <div
        className="fixed inset-0 bg-[#0B1220]/75 backdrop-blur-sm z-40 lg:hidden animate-in fade-in duration-micro"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fixed inset-y-0 right-0 top-0 z-50 w-full sm:w-96 h-dvh bg-[#101A2B] lg:relative lg:inset-auto lg:w-96 lg:h-full lg:z-auto flex flex-col shadow-2xl lg:shadow-none border-l border-[#29374A] min-h-0 shrink-0 transition-all">
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-[#29374A] flex items-center justify-between bg-[#151F30] shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#45CDBB]/12 border border-[#45CDBB]/25 text-[#45CDBB] flex items-center justify-center">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-sm text-[#F4F7FB] leading-none">
                Theme Customizer
              </h3>
              <p className="text-[11px] text-[#9AA9BC] mt-1">
                Customize appearance &amp; preview live
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-9 text-xs text-[#9AA9BC] hover:text-[#45CDBB] px-2.5"
              title="Reset to default theme"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
            {onClose && (
              <button
                onClick={onClose}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#1B293B] transition-colors duration-micro cursor-pointer"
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
              <Label className="font-semibold text-[#F4F7FB] text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-[#45CDBB]" />
                Theme Presets
              </Label>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#45CDBB]/12 text-[#45CDBB] border border-[#45CDBB]/25">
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
                    className={`group relative text-left p-2.5 rounded-xl border transition-colors duration-micro text-xs cursor-pointer ${
                      isSelected
                        ? 'border-[#45CDBB] ring-1 ring-[#45CDBB] bg-[#45CDBB]/10'
                        : 'border-[#29374A] hover:border-[#3A4D66] hover:bg-[#1B293B]/60 bg-[#151F30]'
                    }`}
                  >
                    <div
                      className="h-10 w-full rounded-lg mb-2 p-1.5 border border-black/15 flex items-end justify-between overflow-hidden relative"
                      style={{ backgroundColor: preset.swatch.bg }}
                    >
                      <div
                        className="w-10 h-5 rounded border border-black/15 flex items-center justify-center"
                        style={{ backgroundColor: preset.swatch.card }}
                      >
                        <div
                          className="w-4 h-1.5 rounded-full"
                          style={{ backgroundColor: preset.swatch.accent }}
                        />
                      </div>
                      <div
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: preset.swatch.accent }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-[#F4F7FB]">{preset.name}</span>
                      {isSelected && (
                        <span className="h-4 w-4 rounded-full bg-[#45CDBB] text-[#0B1220] flex items-center justify-center shrink-0">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#9AA9BC] line-clamp-1 mt-0.5">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION B: HEADER IMAGE BANNER */}
          <section className="space-y-3 pt-4 border-t border-[#29374A]">
            <div className="flex items-center justify-between">
              <Label className="font-semibold text-[#F4F7FB] text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <ImageIcon className="w-3.5 h-3.5 text-[#6D9EFF]" />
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
                <div className="relative rounded-xl overflow-hidden border border-[#29374A] bg-[#0B1220] group">
                  <img
                    src={theme.headerImage.url}
                    alt="Header Banner Preview"
                    className="w-full h-24 object-cover"
                  />
                  <div className="absolute inset-0 bg-[#0B1220]/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-7 text-xs"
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

                <div className="flex items-center justify-between text-[11px] text-[#9AA9BC] px-1">
                  <span className="truncate max-w-[180px]">{theme.headerImage.name}</span>
                  <span className="font-mono">{theme.headerImage.size} MB</span>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#29374A] hover:border-[#45CDBB] rounded-xl p-4 text-center cursor-pointer transition-colors duration-micro bg-[#0B1220]/60 hover:bg-[#1B293B]/60 group"
              >
                <UploadCloud className="h-6 w-6 text-[#9AA9BC] group-hover:text-[#45CDBB] mx-auto mb-1.5 transition-colors" />
                <p className="font-semibold text-[#F4F7FB] text-xs">
                  Choose header banner image
                </p>
                <p className="text-[10px] text-[#9AA9BC] mt-0.5">
                  PNG, JPG, WEBP up to 10MB (Local preview)
                </p>
              </div>
            )}
          </section>

          {/* SECTION C: COLORS */}
          <section className="space-y-3.5 pt-4 border-t border-[#29374A]">
            <div className="flex items-center justify-between">
              <Label className="font-semibold text-[#F4F7FB] text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <Sliders className="w-3.5 h-3.5 text-[#45CDBB]" />
                Colors
              </Label>
              <span className="text-[10px] text-[#9AA9BC]">Hex &amp; Palettes</span>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-[#9AA9BC] block">
                Quick Theme Palettes
              </span>
              <div className="flex flex-wrap gap-2">
                {QUICK_COLOR_PALETTES.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => updateTheme('primaryColor', color)}
                    className={`w-6 h-6 rounded-full border border-white/15 transition-transform cursor-pointer ${
                      theme.primaryColor === color ? 'scale-125 ring-2 ring-[#45CDBB]/70' : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: color }}
                    title={`Select ${color}`}
                  />
                ))}
              </div>
            </div>

            {[
              { key: 'primaryColor', title: 'Theme / Primary Color', desc: 'Buttons, focus rings & accents' },
              { key: 'backgroundColor', title: 'Background Color', desc: 'Page canvas behind form' },
              { key: 'cardColor', title: 'Form Card Color', desc: 'Surface of questions card' },
              { key: 'textColor', title: 'Text & Heading Color', desc: 'Question labels & headings' },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between bg-[#151F30] p-2.5 rounded-xl border border-[#29374A]"
              >
                <div>
                  <p className="font-semibold text-[#F4F7FB] text-xs">{item.title}</p>
                  <p className="text-[10px] text-[#9AA9BC]">{item.desc}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-mono text-[#F4F7FB] uppercase">
                    {theme[item.key]}
                  </span>
                  <input
                    type="color"
                    value={theme[item.key]}
                    onChange={(e) => updateTheme(item.key, e.target.value)}
                    className="w-7 h-7 rounded-lg border border-[#29374A] cursor-pointer p-0 bg-transparent"
                  />
                </div>
              </div>
            ))}
          </section>

          {/* SECTION D: TYPOGRAPHY */}
          <section className="space-y-3.5 pt-4 border-t border-[#29374A]">
            <div className="flex items-center justify-between">
              <Label className="font-semibold text-[#F4F7FB] text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <Type className="w-3.5 h-3.5 text-[#45CDBB]" />
                Typography
              </Label>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold text-[#F4F7FB]">Font Family</Label>
              <select
                value={theme.fontFamily}
                onChange={(e) => updateTheme('fontFamily', e.target.value)}
                className="w-full h-10 rounded-xl border border-[#29374A] bg-[#0B1220] px-3 text-xs text-[#F4F7FB] focus:outline-none focus:border-[#45CDBB] font-medium cursor-pointer"
              >
                {FONT_FAMILIES.map((font) => (
                  <option key={font.value} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-semibold text-[#F4F7FB]">Header Size</Label>
                <span className="text-[10px] font-mono text-[#9AA9BC]">{theme.headerFontSize}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {HEADER_FONT_SIZES.map((size) => (
                  <button
                    key={size.value}
                    type="button"
                    onClick={() => updateTheme('headerFontSize', size.value)}
                    className={`py-1.5 rounded-lg border text-center transition-colors duration-micro font-semibold text-[11px] cursor-pointer ${
                      theme.headerFontSize === size.value
                        ? 'border-[#45CDBB] bg-[#45CDBB]/12 text-[#45CDBB]'
                        : 'border-[#29374A] bg-[#151F30] hover:bg-[#1B293B] text-[#F4F7FB]'
                    }`}
                  >
                    {size.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-semibold text-[#F4F7FB]">Question Size</Label>
                <span className="text-[10px] font-mono text-[#9AA9BC]">{theme.questionFontSize}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {QUESTION_FONT_SIZES.map((size) => (
                  <button
                    key={size.value}
                    type="button"
                    onClick={() => updateTheme('questionFontSize', size.value)}
                    className={`py-1.5 rounded-lg border text-center transition-colors duration-micro font-semibold text-[11px] cursor-pointer ${
                      theme.questionFontSize === size.value
                        ? 'border-[#45CDBB] bg-[#45CDBB]/12 text-[#45CDBB]'
                        : 'border-[#29374A] bg-[#151F30] hover:bg-[#1B293B] text-[#F4F7FB]'
                    }`}
                  >
                    {size.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-semibold text-[#F4F7FB]">Description Size</Label>
                <span className="text-[10px] font-mono text-[#9AA9BC]">{theme.descriptionFontSize}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {DESCRIPTION_FONT_SIZES.map((size) => (
                  <button
                    key={size.value}
                    type="button"
                    onClick={() => updateTheme('descriptionFontSize', size.value)}
                    className={`py-1.5 rounded-lg border text-center transition-colors duration-micro font-semibold text-[11px] cursor-pointer ${
                      theme.descriptionFontSize === size.value
                        ? 'border-[#45CDBB] bg-[#45CDBB]/12 text-[#45CDBB]'
                        : 'border-[#29374A] bg-[#151F30] hover:bg-[#1B293B] text-[#F4F7FB]'
                    }`}
                  >
                    {size.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION E: FORM APPEARANCE */}
          <section className="space-y-3.5 pt-4 border-t border-[#29374A] pb-2">
            <div className="flex items-center justify-between">
              <Label className="font-semibold text-[#F4F7FB] text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5 text-[#6D9EFF]" />
                Form Appearance
              </Label>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold text-[#F4F7FB]">Card Corner Radius</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {CARD_RADII.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => updateTheme('cardRadius', r.value)}
                    className={`py-1.5 rounded-lg border text-center transition-colors duration-micro font-semibold text-[11px] cursor-pointer ${
                      currentRadius === r.value
                        ? 'border-[#45CDBB] bg-[#45CDBB]/12 text-[#45CDBB]'
                        : 'border-[#29374A] bg-[#151F30] hover:bg-[#1B293B] text-[#F4F7FB]'
                    }`}
                  >
                    {r.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold text-[#F4F7FB]">Card Shadow</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {CARD_SHADOWS.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => updateTheme('cardShadow', s.value)}
                    className={`py-1.5 rounded-lg border text-center transition-colors duration-micro font-semibold text-[11px] cursor-pointer ${
                      currentShadow === s.value
                        ? 'border-[#45CDBB] bg-[#45CDBB]/12 text-[#45CDBB]'
                        : 'border-[#29374A] bg-[#151F30] hover:bg-[#1B293B] text-[#F4F7FB]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold text-[#F4F7FB]">Submit Button Style</Label>
              <div className="grid grid-cols-2 gap-2">
                {BUTTON_STYLES.map((btn) => (
                  <button
                    key={btn.value}
                    type="button"
                    onClick={() => updateTheme('buttonStyle', btn.value)}
                    className={`p-2.5 rounded-xl border text-left transition-colors duration-micro cursor-pointer ${
                      theme.buttonStyle === btn.value
                        ? 'border-[#45CDBB] bg-[#45CDBB]/12'
                        : 'border-[#29374A] bg-[#151F30] hover:bg-[#1B293B]'
                    }`}
                  >
                    <p className="font-semibold text-xs text-[#F4F7FB]">{btn.label}</p>
                    <p className="text-[10px] text-[#9AA9BC] mt-0.5">{btn.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Save Action Bar at the Bottom */}
        {onSave && (
          <div className="p-4 border-t border-[#29374A] bg-[#151F30] shrink-0 space-y-2">
            {saveStatus && (
              <div
                className={`p-2 rounded-lg text-xs flex items-center gap-1.5 animate-in fade-in ${
                  saveStatus.type === 'success'
                    ? 'bg-[#35C98A]/10 text-[#35C98A] border border-[#35C98A]/30'
                    : 'bg-[#EF747B]/10 text-[#EF747B] border border-[#EF747B]/30'
                }`}
              >
                {saveStatus.type === 'success' ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">{saveStatus.message}</span>
              </div>
            )}

            <Button
              type="button"
              onClick={onSave}
              disabled={saving || !hasChanges}
              className="w-full h-10 font-semibold text-xs flex items-center justify-center gap-2"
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
                  <Check className="w-3.5 h-3.5 text-[#35C98A]" />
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
