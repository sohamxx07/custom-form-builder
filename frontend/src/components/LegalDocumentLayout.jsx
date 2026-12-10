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
    <div className="flex flex-col min-h-screen bg-[#0B1220] text-[#F4F7FB]">
      {/* Dark Premium Legal Header */}
      <section className="bg-[#101A2B] text-[#F4F7FB] border-b border-[#29374A] py-10 sm:py-14 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#45CDBB]/15 blur-3xl pointer-events-none" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#9AA9BC] hover:text-[#F4F7FB] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to CloudForms</span>
            </Link>
            <Badge variant="cyan" className="text-xs font-semibold px-3 py-1 bg-[#45CDBB]/15 text-[#45CDBB] border-[#45CDBB]/30">
              {badgeLabel}
            </Badge>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#F4F7FB]">{title}</h1>
            <p className="text-sm sm:text-base text-[#9AA9BC] max-w-2xl leading-relaxed">
              {subtitle}
            </p>
            <p className="text-xs text-[#9AA9BC]/80 font-medium">{lastUpdatedNote}</p>
          </div>
        </div>
      </section>

      {/* Document Body */}
      <section className="flex-1 py-8 sm:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div
            role="note"
            className="rounded-xl border border-[#E9B45B]/30 bg-[#E9B45B]/10 p-4 sm:p-5 flex items-start gap-3.5 text-[#F4F7FB]"
          >
            <AlertTriangle className="w-5 h-5 text-[#E9B45B] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm leading-relaxed space-y-1">
              <p className="font-semibold text-[#E9B45B]">Draft Notice — Pending Legal &amp; Company Review</p>
              <p className="text-[#9AA9BC]">{draftNotice}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-4 lg:sticky lg:top-24">
              <Card className="border-[#29374A] bg-[#151F30] shadow-card rounded-xl">
                <CardContent className="p-4 sm:p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#45CDBB] mb-3">
                    On This Page
                  </p>
                  <nav aria-label="Document sections" className="flex flex-wrap lg:flex-col gap-1.5">
                    {sections.map((section, idx) => (
                      <a
                        key={section.id}
                        href={`#${section.id}`}
                        className="text-xs font-medium text-[#F4F7FB] bg-[#0B1220] lg:bg-transparent hover:bg-[#1B293B] hover:text-[#45CDBB] border border-[#29374A] lg:border-transparent px-3 py-1.5 rounded-lg transition-colors"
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
                  className="border-[#29374A] bg-[#151F30] shadow-card rounded-xl scroll-mt-24"
                >
                  <CardContent className="p-5 sm:p-7 space-y-3">
                    <h2 className="text-base sm:text-lg font-bold text-[#F4F7FB] flex items-center gap-2.5">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#45CDBB]/15 border border-[#45CDBB]/30 text-[#45CDBB] text-xs font-bold shrink-0">
                        {idx + 1}
                      </span>
                      <span>{section.title}</span>
                    </h2>

                    <div className="text-sm text-[#9AA9BC] leading-relaxed space-y-2.5">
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
                        <div className="mt-2 rounded-lg bg-[#6D9EFF]/10 border border-[#6D9EFF]/25 px-3.5 py-2.5 text-xs text-[#6D9EFF] font-medium">
                          Company Review Note: {section.reviewNote}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Card className="border-[#29374A] bg-[#151F30] shadow-card rounded-xl">
            <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#F4F7FB]">
                  Questions for CloudRegex Infotech Pvt Ltd?
                </p>
                <p className="text-xs text-[#9AA9BC]">
                  Reach our team at{' '}
                  <a
                    href="mailto:support@cloudforms.io"
                    className="font-semibold text-[#45CDBB] hover:underline"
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
                        <ShieldCheck className="w-4 h-4 text-[#45CDBB]" />
                      ) : (
                        <FileText className="w-4 h-4 text-[#6D9EFF]" />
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
