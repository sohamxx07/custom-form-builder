import React from 'react';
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
  return (
    <div className="flex flex-col min-h-screen bg-[#F7F5F0] text-[#292720]">
      {/* Dark Premium Legal Header */}
      <section className="bg-[#F1EFE9] text-[#292720] border-b border-[#E7E3DA] py-10 sm:py-14 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#D97757]/15 blur-3xl pointer-events-none" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#68665F] hover:text-[#292720] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to CloudForms</span>
            </Link>
            <Badge variant="cyan" className="text-xs font-semibold px-3 py-1 bg-[#D97757]/15 text-[#D97757] border-[#D97757]/30">
              {badgeLabel}
            </Badge>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#292720]">{title}</h1>
            <p className="text-sm sm:text-base text-[#68665F] max-w-2xl leading-relaxed">
              {subtitle}
            </p>
            <p className="text-xs text-[#68665F]/80 font-medium">{lastUpdatedNote}</p>
          </div>
        </div>
      </section>

      {/* Document Body */}
      <section className="flex-1 py-8 sm:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div
            role="note"
            className="rounded-xl border border-[#B98137]/30 bg-[#B98137]/10 p-4 sm:p-5 flex items-start gap-3.5 text-[#292720]"
          >
            <AlertTriangle className="w-5 h-5 text-[#B98137] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm leading-relaxed space-y-1">
              <p className="font-semibold text-[#B98137]">Draft Notice — Pending Legal &amp; Company Review</p>
              <p className="text-[#68665F]">{draftNotice}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-4 lg:sticky lg:top-24">
              <Card className="border-[#E7E3DA] bg-[#FFFFFF] shadow-card rounded-xl">
                <CardContent className="p-4 sm:p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D97757] mb-3">
                    On This Page
                  </p>
                  <nav aria-label="Document sections" className="flex flex-wrap lg:flex-col gap-1.5">
                    {sections.map((section, idx) => (
                      <a
                        key={section.id}
                        href={`#${section.id}`}
                        className="text-xs font-medium text-[#292720] bg-[#F7F5F0] lg:bg-transparent hover:bg-[#F1EFE9] hover:text-[#D97757] border border-[#E7E3DA] lg:border-transparent px-3 py-1.5 rounded-lg transition-colors"
                      >
                        {idx + 1}. {section.title}
                      </a>
                    ))}
                  </nav>
                </CardContent>
              </Card>
            </aside>

            <div className="lg:col-span-8 space-y-4">
              {sections.map((section, idx) => (
                <Card
                  key={section.id}
                  id={section.id}
                  className="border-[#E7E3DA] bg-[#FFFFFF] shadow-card rounded-xl scroll-mt-24"
                >
                  <CardContent className="p-5 sm:p-7 space-y-3">
                    <h2 className="text-base sm:text-lg font-bold text-[#292720] flex items-center gap-2.5">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#D97757]/15 border border-[#D97757]/30 text-[#D97757] text-xs font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <span>{section.title}</span>
                    </h2>

                    <div className="text-sm text-[#68665F] leading-relaxed space-y-2.5">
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
                        <div className="mt-2 rounded-lg bg-[#4D766B]/10 border border-[#4D766B]/25 px-3.5 py-2.5 text-xs text-[#4D766B] font-medium">
                          Company Review Note: {section.reviewNote}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Card className="border-[#E7E3DA] bg-[#FFFFFF] shadow-card rounded-xl">
            <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#292720]">
                  Questions for CloudRegex Infotech Pvt Ltd?
                </p>
                <p className="text-xs text-[#68665F]">
                  Reach our team at{' '}
                  <a
                    href="mailto:support@cloudforms.io"
                    className="font-semibold text-[#D97757] hover:underline"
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
                        <ShieldCheck className="w-4 h-4 text-[#D97757]" />
                      ) : (
                        <FileText className="w-4 h-4 text-[#4D766B]" />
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
