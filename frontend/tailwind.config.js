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
          dark: "#3730A3",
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
          primary: "#5428D8",       // Primary Violet
          primaryHover: "#461EC0",  // Hover Violet
          sidebar: "#21145C",       // Dark Sidebar / Navy Purple
          lavender: "#F1EEFF",      // Lavender Background
          blue: "#3978E8",          // Accent Blue
          success: "#16A36A",       // Success Green
          navy: "#19164B",          // Text Navy
          border: "#E3DCFF",        // Subtle Lavender Border
          surface: "#FFFFFF",       // Clean Card White
          tint: "#FAF9FF",          // Lightly Tinted Card Surface
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        'xs': '0 1px 2px 0 rgba(25, 22, 75, 0.05)',
        '2xs': '0 1px 1px 0 rgba(25, 22, 75, 0.04)',
        'brand': '0 10px 25px -5px rgba(84, 40, 216, 0.16), 0 8px 10px -6px rgba(84, 40, 216, 0.10)',
        'brand-lg': '0 20px 35px -10px rgba(33, 20, 92, 0.25)',
        'card': '0 4px 20px -4px rgba(33, 20, 92, 0.06), 0 1px 3px 0 rgba(84, 40, 216, 0.04)',
      },
    },
  },
  plugins: [],
};
