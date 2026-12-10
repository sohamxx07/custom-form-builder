/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Outfit', 'Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          dark: "#C76546",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        brand: {
          bg: "#F7F5F0",
          sidebar: "#F1EFE9",
          surface: "#FFFFFF",
          elevated: "#FFFFFF",
          border: "#E7E3DA",
          borderStrong: "#D8D2C7",
          text: "#292720",
          muted: "#68665F",
          subtle: "#918E85",
          terracotta: "#D97757",
          terracottaHover: "#C76546",
          sage: "#4D766B",
          success: "#368467",
          warning: "#B98137",
          danger: "#C45C55",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      transitionDuration: {
        micro: "180ms",
        panel: "280ms",
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgba(41, 39, 32, 0.04)',
        'xs': '0 1px 3px 0 rgba(41, 39, 32, 0.06)',
        'card': '0 1px 3px 0 rgba(41, 39, 32, 0.05), 0 1px 2px -1px rgba(41, 39, 32, 0.04)',
        'card-hover': '0 8px 24px -6px rgba(41, 39, 32, 0.09)',
        'elevated': '0 16px 38px -12px rgba(41, 39, 32, 0.14)',
        'brand-sm': '0 1px 3px rgba(41, 39, 32, 0.08)',
        'brand-md': '0 6px 18px -4px rgba(41, 39, 32, 0.10)',
        'brand-lg': '0 16px 36px -8px rgba(41, 39, 32, 0.14)',
      },
    },
  },
  plugins: [],
};
