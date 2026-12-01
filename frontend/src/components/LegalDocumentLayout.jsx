import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Mail, FileText, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Footer from './Footer';

/**
 * Shared responsive page shell for CloudForms legal draft documents (/privacy, /terms).
 */
const LegalDocumentLayout = ({
  badgeLabel,
  title,
  subtitle,
  draftNotice,
  lastUpdatedNote,
  alternateLink,
  sections,
}) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [title]);

  return (
    <div className="flex flex-col min-h-screen bg-[#F1EEFF]">
      {/* Gradient Header */}
      <section
        className="text-white py-12 sm:py-16 border-b border-white/10"
        style={{
          background: 'linear-gradient(135deg, #21145C 0%, #361C94 55%, #5428D8 100%)',
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-indigo-100 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to CloudForms</span>
            </Link>
            <Badge className="bg-white/15 text-white border-white/25 hover:bg-white/20 text-xs font-semibold px-3 py-1">
              {badgeLabel}
            </Badge>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{title}</h1>
            <p className="text-sm sm:text-base text-indigo-100/90 max-w-2xl leading-relaxed">
              {subtitle}
            </p>
            <p className="text-xs text-indigo-200/80 font-medium">{lastUpdatedNote}</p>
          </div>
        </div>
      </section>

      {/* Document Body */}
      <section className="flex-1 py-8 sm:py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Draft Review Notice */}
          <div
            role="note"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5 flex items-start gap-3.5 text-amber-950 shadow-sm"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm leading-relaxed space-y-1">
              <p className="font-bold text-amber-900">Draft Notice — Pending Legal &amp; Company Review</p>
              <p>{draftNotice}</p>
            </div>
          </div>

          {/* Quick Section Navigation */}
          <Card className="border-[#E3DCFF] bg-white shadow-card rounded-2xl">
            <CardContent className="p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#5428D8] mb-3">
                On This Page
              </p>
              <div className="flex flex-wrap gap-2">
                {sections.map((section, idx) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="text-xs font-medium text-[#19164B] bg-[#F6F4FF] hover:bg-[#EAE4FF] border border-[#E3DCFF] px-3 py-1.5 rounded-lg transition"
                  >
                    {idx + 1}. {section.title}
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Sections */}
          <div className="space-y-4">
            {sections.map((section, idx) => (
              <Card
                key={section.id}
                id={section.id}
                className="border-[#E3DCFF] bg-white shadow-card rounded-2xl scroll-mt-24"
              >
                <CardContent className="p-5 sm:p-7 space-y-3">
                  <h2 className="text-base sm:text-lg font-bold text-[#19164B] flex items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#F1EEFF] text-[#5428D8] text-xs font-extrabold shrink-0">
                      {idx + 1}
                    </span>
                    <span>{section.title}</span>
                  </h2>

                  <div className="text-sm text-[#4A476F] leading-relaxed space-y-2.5">
                    {section.paragraphs?.map((para, pIdx) => (
                      <p key={pIdx}>{para}</p>
                    ))}

                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1.5 pt-0.5">
                        {section.bullets.map((item, bIdx) => (
                          <li key={bIdx}>{item}</li>
                        ))}
                      </ul>
                    )}

                    {section.reviewNote && (
                      <div className="mt-2 rounded-xl bg-[#FAF9FF] border border-[#E3DCFF] px-3.5 py-2.5 text-xs text-[#5428D8] font-medium">
                        Company Review Note: {section.reviewNote}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Bottom Cross-Navigation & Contact */}
          <Card className="border-[#E3DCFF] bg-white shadow-card rounded-2xl">
            <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#19164B]">
                  Questions for CloudRegex Infotech Pvt Ltd?
                </p>
                <p className="text-xs text-[#5E5B85]">
                  Reach our team at{' '}
                  <a
                    href="mailto:support@cloudforms.io"
                    className="font-semibold text-[#5428D8] hover:underline"
                  >
                    support@cloudforms.io
                  </a>
                  .
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {alternateLink && (
                  <Button asChild variant="outline" size="sm" className="gap-1.5">
                    <Link to={alternateLink.to}>
                      {alternateLink.icon === 'privacy' ? (
                        <ShieldCheck className="w-4 h-4 text-[#5428D8]" />
                      ) : (
                        <FileText className="w-4 h-4 text-[#5428D8]" />
                      )}
                      <span>{alternateLink.label}</span>
                    </Link>
                  </Button>
                )}
                <Button asChild size="sm" className="gap-1.5">
                  <a href="mailto:support@cloudforms.io">
                    <Mail className="w-4 h-4" />
                    <span>Contact Support</span>
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LegalDocumentLayout;
