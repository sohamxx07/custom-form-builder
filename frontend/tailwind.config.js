/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          dark: "#5249CC",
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
          midnight: "#14213D",
          midnightHover: "#1C2D52",
          indigo: "#635BDB",
          indigoHover: "#5249CC",
          cyan: "#20B8C5",
          cyanHover: "#199CA8",
          cyanTint: "#E7F8FA",
          lavender: "#EEEAFE",
          lavenderHover: "#E3DCFD",
          lavenderBorder: "#DDD5FA",
          canvas: "#F5F6FA",
          surface: "#FFFFFF",
          ink: "#172033",
          muted: "#68738A",
          border: "#E3E7F0",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgba(20, 33, 61, 0.03)',
        'xs': '0 1px 3px 0 rgba(20, 33, 61, 0.05)',
        'card': '0 2px 6px -1px rgba(20, 33, 61, 0.05), 0 1px 2px -1px rgba(20, 33, 61, 0.04)',
        'card-hover': '0 10px 24px -6px rgba(20, 33, 61, 0.10), 0 2px 6px -2px rgba(99, 91, 219, 0.08)',
        'indigo-glow': '0 6px 18px -4px rgba(99, 91, 219, 0.35), 0 2px 6px -2px rgba(20, 33, 61, 0.08)',
        'brand': '0 8px 22px -6px rgba(99, 91, 219, 0.22), 0 2px 6px -2px rgba(20, 33, 61, 0.06)',
        'brand-lg': '0 18px 36px -10px rgba(20, 33, 61, 0.16), 0 4px 12px -4px rgba(99, 91, 219, 0.10)',
      },
    },
  },
  plugins: [],
};
