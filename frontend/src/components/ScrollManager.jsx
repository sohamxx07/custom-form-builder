import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function resetNestedScrollContainers() {
  if (typeof document === 'undefined') return;
  const containers = document.querySelectorAll('[data-scroll-reset="true"]');
  containers.forEach((el) => {
    el.scrollTop = 0;
    el.scrollLeft = 0;
  });
}

function scrollToHashTarget(hash) {
  if (!hash || typeof document === 'undefined') return false;
  const targetId = hash.replace(/^#/, '');
  if (!targetId) return false;
  const target = document.getElementById(targetId);
  if (!target) return false;

  target.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });
  return true;
}

/**
 * Navigation-aware scroll manager for React Router:
 * - Resets scroll to top on forward/replace pathname changes (never on query-only updates).
 * - Smoothly scrolls to hash targets (respecting prefers-reduced-motion).
 * - Restores prior scroll position on browser Back/Forward (POP) navigation.
 * - Resets marked nested scroll containers ([data-scroll-reset="true"]) without disrupting
 *   independent internal panels such as Form Studio's canvas when staying on the same page.
 */
const ScrollManager = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const scrollPositionsRef = useRef(new Map());
  const prevPathnameRef = useRef(location.pathname);
  const activeKeyRef = useRef(location.key || location.pathname);

  // Disable browser's implicit scroll restoration so POP restoration is consistent across routes
  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      const prev = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';
      return () => {
        window.history.scrollRestoration = prev;
      };
    }
    return undefined;
  }, []);

  // Track current scrollY for the active history entry
  useEffect(() => {
    activeKeyRef.current = location.key || location.pathname;
    let rafId = null;

    const recordScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        scrollPositionsRef.current.set(activeKeyRef.current, {
          x: window.scrollX || 0,
          y: window.scrollY || 0,
        });
        rafId = null;
      });
    };

    window.addEventListener('scroll', recordScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', recordScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      scrollPositionsRef.current.set(activeKeyRef.current, {
        x: window.scrollX || 0,
        y: window.scrollY || 0,
      });
    };
  }, [location.key, location.pathname]);

  useEffect(() => {
    const pathnameChanged = prevPathnameRef.current !== location.pathname;
    prevPathnameRef.current = location.pathname;

    // 1. Hash anchor navigation (e.g. /#features, /#how-it-works, /#faq)
    if (location.hash) {
      if (scrollToHashTarget(location.hash)) {
        return undefined;
      }
      const timer = window.setTimeout(() => {
        scrollToHashTarget(location.hash);
      }, 60);
      return () => window.clearTimeout(timer);
    }

    // 2. Browser Back / Forward (POP): restore saved position when available
    if (navigationType === 'POP') {
      const entryKey = location.key || location.pathname;
      const saved = scrollPositionsRef.current.get(entryKey);
      if (saved) {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: saved.y, left: saved.x, behavior: 'auto' });
        });
      }
      return undefined;
    }

    // 3. Pathname navigation (PUSH / REPLACE): reset scroll to top; ignore query-only updates
    if (pathnameChanged) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
      }
      resetNestedScrollContainers();
    }

    return undefined;
  }, [location.pathname, location.hash, location.key, navigationType]);

  return null;
};

export default ScrollManager;
