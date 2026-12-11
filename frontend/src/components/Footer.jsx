import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, ExternalLink } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="relative bg-[#F1F5F9] text-[#64748B] border-t border-[#E2E8F0]">
      <div
        aria-hidden="true"
        className="h-px w-full bg-gradient-to-r from-transparent via-[#4F46E5]/40 to-transparent"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center space-x-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-2xs p-1 border border-[#E2E8F0] group-hover:scale-105 transition-transform duration-micro">
                <img src="/logo.png" alt="CloudForms Logo" className="h-full w-full object-contain" />
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-[#0F172A]">
                CloudForms
              </span>
            </Link>
            <p className="text-sm text-[#64748B] max-w-sm leading-relaxed">
              Build custom forms, customize themes, publish shareable links, and export structured responses to Excel in one workspace.
            </p>
            <div className="pt-1">
              <a
                href="mailto:support@cloudforms.io"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] px-3.5 py-2 rounded-lg transition-colors duration-micro"
              >
                <Mail className="h-3.5 w-3.5 text-[#4F46E5]" />
                support@cloudforms.io
              </a>
            </div>
          </div>

          {/* Product Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              Product
            </h4>
            <ul className="space-y-2.5 text-sm text-[#64748B]">
              <li>
                <Link to="/#features" className="hover:text-[#0F172A] transition-colors">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-[#0F172A] transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-[#0F172A] transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="hover:text-[#0F172A] transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-[#64748B]">
              <li>
                <Link to="/register" className="hover:text-[#0F172A] transition-colors">
                  Get Started Free
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#0F172A] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#0F172A] transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/forms/new" className="hover:text-[#0F172A] transition-colors">
                  Create New Form
                </Link>
              </li>
            </ul>
          </div>

          {/* Company & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              Company
            </h4>
            <div className="flex items-center gap-2.5 pt-0.5">
              <img
                src="/logo.png"
                alt="CloudRegex Infotech Pvt Ltd"
                className="h-7 w-7 rounded-lg object-contain bg-white p-0.5 border border-[#E2E8F0] shrink-0"
              />
              <span className="text-sm font-bold text-[#0F172A]">
                CloudRegex Infotech Pvt Ltd
              </span>
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Baramati, Maharashtra, India
            </p>
            <ul className="space-y-2 text-xs text-[#64748B] pt-1">
              <li>
                <Link to="/#about" className="hover:text-[#0F172A] transition-colors">
                  About CloudForms
                </Link>
              </li>
              <li>
                <Link to="/#contact" className="hover:text-[#0F172A] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <a
                  href="https://cloudregex.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#4F46E5] hover:text-[#4338CA] font-semibold transition-colors"
                >
                  <span>cloudregex.com</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#E2E8F0] flex flex-col md:flex-row items-center justify-between text-xs text-[#64748B] gap-4">
          <p className="text-center md:text-left">
            &copy; {new Date().getFullYear()} CloudForms. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link to="/privacy" className="text-[#0F172A] hover:text-[#4F46E5] transition-colors font-medium">
              Privacy Policy
            </Link>
            <span className="text-[#918E85]" aria-hidden="true">
              &bull;
            </span>
            <Link to="/terms" className="text-[#0F172A] hover:text-[#4F46E5] transition-colors font-medium">
              Terms of Service
            </Link>
          </div>
          <p className="text-center md:text-right">
            A product by{' '}
            <a
              href="https://cloudregex.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0F172A] hover:underline underline-offset-2 font-semibold transition-colors"
            >
              CloudRegex Infotech Pvt Ltd
            </a>
            , Baramati, Maharashtra, India
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
