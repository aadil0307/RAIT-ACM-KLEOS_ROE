/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        paper: '#ECE6D6',
        paperRaised: '#F5F1E6',
        paperLine: '#C9C0A8',
        ink: '#1B2A4A',
        inkSoft: '#46506B',
        stampRed: '#A23B2E',
        verifiedGreen: '#2F6F4F',
        warnAmber: '#B8862E',
        surface: '#fff9ef',
        surfaceDim: '#e3d9c1',
        surfaceContainerLowest: '#ffffff',
        surfaceContainerLow: '#fdf3d9',
        surfaceContainer: '#f7edd4',
        surfaceContainerHigh: '#f1e8ce',
        surfaceContainerHighest: '#ece2c9',
        onSurface: '#201b0c',
        onSurfaceVariant: '#45464e',
        primaryContainer: '#1b2a4a',
        outline: '#75777f',
        outlineVariant: '#c5c6cf',
        secondary: '#a33c2f',
        background: '#fff9ef',
        onTertiaryContainer: '#5f9f7b',
      },
      fontFamily: {
        mono: ['IBM Plex Mono', 'Courier New', 'monospace'],
        sans: ['IBM Plex Sans', 'System', 'sans-serif'],
      },
      borderRadius: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
