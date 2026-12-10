import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, ExternalLink } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="relative bg-[#0B1220] text-[#9AA9BC] border-t border-[#29374A]">
      <div
        aria-hidden="true"
        className="h-px w-full bg-gradient-to-r from-transparent via-[#45CDBB]/50 to-transparent"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center space-x-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm p-1 border border-white/15 group-hover:scale-105 transition-transform">
                <img src="/logo.png" alt="CloudForms Logo" className="h-full w-full object-contain" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                CloudForms
              </span>
            </Link>
            <p className="text-sm text-slate-300/85 max-w-sm leading-relaxed">
              Build custom forms, customize themes, publish shareable links, and export structured responses to Excel in one workspace.
            </p>
            <div className="pt-1">
              <a
                href="mailto:support@cloudforms.io"
                className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2 rounded-lg transition"
              >
                <Mail className="h-3.5 w-3.5 text-[#45CDBB]" />
                support@cloudforms.io
              </a>
            </div>
          </div>

          {/* Product Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Product
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-300/80">
              <li>
                <Link to="/#features" className="hover:text-white transition">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-white transition">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-white transition">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="hover:text-white transition">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-300/80">
              <li>
                <Link to="/register" className="hover:text-white transition">
                  Get Started Free
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/forms/new" className="hover:text-white transition">
                  Create New Form
                </Link>
              </li>
            </ul>
          </div>

          {/* Company & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Company
            </h4>
            <div className="flex items-center gap-2.5 pt-0.5">
              <img
                src="/logo.png"
                alt="CloudRegex Infotech Pvt Ltd"
                className="h-7 w-7 rounded-lg object-contain bg-white p-0.5 border border-white/15 shrink-0"
              />
              <span className="text-sm font-bold text-white">
                CloudRegex Infotech Pvt Ltd
              </span>
            </div>
            <p className="text-xs text-slate-300/80 leading-relaxed">
              Baramati, Maharashtra, India
            </p>
            <ul className="space-y-2 text-xs text-slate-300/80 pt-1">
              <li>
                <Link to="/#about" className="hover:text-white transition">
                  About CloudForms
                </Link>
              </li>
              <li>
                <Link to="/#contact" className="hover:text-white transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <a
                  href="https://cloudregex.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#45CDBB] hover:text-[#F4F7FB] font-semibold transition"
                >
                  <span>cloudregex.com</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p className="text-center md:text-left">
            &copy; {new Date().getFullYear()} CloudForms. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link to="/privacy" className="text-slate-300 hover:text-white transition font-medium">
              Privacy Policy
            </Link>
            <span className="text-slate-600" aria-hidden="true">
              &bull;
            </span>
            <Link to="/terms" className="text-slate-300 hover:text-white transition font-medium">
              Terms of Service
            </Link>
          </div>
          <p className="text-center md:text-right">
            A product by{' '}
            <a
              href="https://cloudregex.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white hover:underline underline-offset-2 font-semibold transition"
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
