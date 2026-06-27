/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cabinet Grotesk"', "Inter", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          green: "#02A95C",
          "green-dark": "#017F45",
          "green-soft": "#E8F7EF",
          "green-ink": "#0B3D24",
        },
        ink: {
          900: "#0B1220",
          800: "#111827",
          700: "#1F2937",
          500: "#374151",
          400: "#6B7280",
          300: "#9CA3AF",
          200: "#D1D5DB",
          100: "#F3F4F6",
          50: "#F7F9FA",
        },
        spark: "#F2C94C",
        coral: "#F25C5C",
      },
      boxShadow: {
        soft: "0 6px 24px rgba(17, 24, 39, 0.06)",
        lift: "0 16px 48px rgba(2, 169, 92, 0.18)",
        glass: "0 8px 32px rgba(11, 18, 32, 0.06)",
      },
      backgroundImage: {
        "grid-soft":
          "radial-gradient(circle at 1px 1px, rgba(17, 24, 39, 0.06) 1px, transparent 0)",
      },
      keyframes: {
        "fade-in-up": {
          from: { opacity: 0, transform: "translateY(8px)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
        "tile-pop": {
          "0%": { transform: "scale(0.6)", opacity: 0 },
          "60%": { transform: "scale(1.08)", opacity: 1 },
          "100%": { transform: "scale(1)", opacity: 1 },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "fade-in-up": "fade-in-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "tile-pop": "tile-pop 0.5s cubic-bezier(0.22, 1.5, 0.36, 1) forwards",
        shimmer: "shimmer 3s linear infinite",
      },
    },
  },
  plugins: [],
};
