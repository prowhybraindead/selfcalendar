import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        app: {
          bg: '#000000',
          glass: 'rgba(255,255,255,0.06)',
          neonCyan: '#00f5ff',
          neonPurple: '#c026d3',
        },
      },
      boxShadow: {
        neon: '0 0 20px rgba(0,245,255,0.25), 0 0 36px rgba(192,38,211,0.2)',
        neonStrong: '0 0 24px rgba(0,245,255,0.4), 0 0 48px rgba(192,38,211,0.35)',
      },
      backgroundImage: {
        'neon-gradient': 'linear-gradient(135deg, #00f5ff 0%, #c026d3 100%)',
        'noise-pattern': 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.06) 0, transparent 35%), radial-gradient(circle at 80% 0%, rgba(0,245,255,0.08) 0, transparent 32%), radial-gradient(circle at 50% 100%, rgba(192,38,211,0.09) 0, transparent 40%)',
      },
      borderRadius: {
        glass: '1.25rem',
      },
    },
  },
  plugins: [],
};

export default config;
