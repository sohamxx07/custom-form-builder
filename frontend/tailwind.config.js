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
        display: ['Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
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
          dark: "#35B3A2",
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
          bg: "#0B1220",
          sidebar: "#101A2B",
          surface: "#151F30",
          elevated: "#1B293B",
          border: "#29374A",
          text: "#F4F7FB",
          muted: "#9AA9BC",
          teal: "#45CDBB",
          tealHover: "#35B3A2",
          blue: "#6D9EFF",
          success: "#35C98A",
          warning: "#E9B45B",
          danger: "#EF747B",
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
        '2xs': '0 1px 2px 0 rgba(4, 8, 16, 0.35)',
        'xs': '0 2px 4px 0 rgba(4, 8, 16, 0.4)',
        'card': '0 2px 10px -2px rgba(4, 8, 16, 0.45)',
        'card-hover': '0 10px 28px -6px rgba(4, 8, 16, 0.6)',
        'elevated': '0 18px 42px -10px rgba(4, 8, 16, 0.72)',
      },
    },
  },
  plugins: [],
};
