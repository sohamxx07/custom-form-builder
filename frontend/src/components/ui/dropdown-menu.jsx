import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

const DropdownContext = createContext({
  open: false,
  setOpen: () => {},
  triggerRef: { current: null },
  contentRef: { current: null },
});

const DropdownMenu = ({ children }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      const inTrigger = containerRef.current?.contains(event.target);
      const inMenu = contentRef.current?.contains(event.target);
      if (!inTrigger && !inMenu) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus?.();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <DropdownContext.Provider value={{ open, setOpen, triggerRef, contentRef }}>
      <div
        ref={containerRef}
        className="relative inline-flex items-center text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </DropdownContext.Provider>
  );
};

const DropdownMenuTrigger = ({ children, asChild, ...props }) => {
  const { open, setOpen, triggerRef } = useContext(DropdownContext);

  const setRef = (node) => {
    triggerRef.current = node;
    if (typeof children.ref === 'function') children.ref(node);
    else if (children.ref) children.ref.current = node;
  };

  return React.cloneElement(children, {
    ref: setRef,
    'aria-expanded': open,
    'aria-haspopup': 'menu',
    onClick: (e) => {
      e.stopPropagation();
      children.props.onClick?.(e);
      setOpen((prev) => !prev);
    },
    ...props,
  });
};

const DropdownMenuContent = ({ className, align = 'right', sideOffset = 6, children, ...props }) => {
  const { open, triggerRef, contentRef } = useContext(DropdownContext);
  const [coords, setCoords] = useState({ top: -9999, left: -9999, placed: false, origin: 'top right' });

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const menuEl = contentRef.current;
    if (!triggerEl || !menuEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const menuRect = menuEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;

    // Vertical placement: flip upward if insufficient space below and more room above
    const spaceBelow = vh - triggerRect.bottom;
    const spaceAbove = triggerRect.top;
    const openUpward = spaceBelow < menuRect.height + sideOffset + pad && spaceAbove > spaceBelow;

    let top = openUpward
      ? triggerRect.top - menuRect.height - sideOffset
      : triggerRect.bottom + sideOffset;
    top = Math.max(pad, Math.min(top, vh - menuRect.height - pad));

    // Horizontal placement: align right or left, clamped safely inside viewport
    let left =
      align === 'left'
        ? triggerRect.left
        : triggerRect.right - menuRect.width;
    left = Math.max(pad, Math.min(left, vw - menuRect.width - pad));

    const origin = `${openUpward ? 'bottom' : 'top'} ${align === 'left' ? 'left' : 'right'}`;
    setCoords({ top, left, placed: true, origin });
  }, [align, sideOffset, triggerRef, contentRef]);

  useLayoutEffect(() => {
    if (!open) {
      setCoords((prev) => ({ ...prev, placed: false }));
      return;
    }
    updatePosition();
    const handleReposition = () => updatePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition]);

  if (!open) return null;

  const menuNode = (
    <div
      ref={contentRef}
      role="menu"
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        transformOrigin: coords.origin,
        opacity: coords.placed ? 1 : 0,
        transform: coords.placed ? 'scale(1) translateY(0)' : 'scale(0.96) translateY(-4px)',
        transition: 'opacity 160ms var(--cf-ease-standard), transform 160ms var(--cf-ease-standard)',
      }}
      className={cn(
        'z-[90] min-w-[12.5rem] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-1.5 text-[#0F172A] shadow-elevated',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );

  if (typeof document === 'undefined') return menuNode;
  return createPortal(menuNode, document.body);
};

const DropdownMenuItem = ({ className, children, onClick, disabled, ...props }) => {
  const { setOpen } = useContext(DropdownContext);

  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      className={cn(
        'relative flex w-full cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#0F172A] outline-none transition-colors duration-micro hover:bg-[#EEF2FF] hover:text-[#4F46E5] focus-visible:bg-[#EEF2FF] focus-visible:text-[#4F46E5] disabled:pointer-events-none disabled:opacity-50',
        className
      )}
      onClick={(e) => {
        e.stopPropagation();
        if (disabled) return;
        onClick?.(e);
        setOpen(false);
      }}
      {...props}
    >
      {children}
    </button>
  );
};

const DropdownMenuSeparator = ({ className, ...props }) => (
  <div role="separator" className={cn('-mx-1 my-1 h-px bg-[#E2E8F0]', className)} {...props} />
);

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
};
