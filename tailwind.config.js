// Tailwind CSS v3 config for Aarambh Names (was inline in index.html).
// Rebuild assets/css/app.css after changing classes or this file: npm run build:css
/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./index.html', './assets/js/**/*.js'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['"Plus Jakarta Sans"', 'sans-serif'],
                heading: ['"Playfair Display"', 'serif'],
            },
            colors: {
                // Brand palette: terracotta-saffron (orange), temple gold (amber),
                // warm ivory neutrals (stone) and royal indigo (royal).
                orange: { 50: '#FDF4EE', 100: '#FBE5D6', 200: '#F6C9AC', 300: '#EFA67B', 400: '#E5814D', 500: '#D9622B', 600: '#C2501F', 700: '#A0401A', 800: '#7F341A', 900: '#682D18' },
                amber:  { 50: '#FBF7EB', 100: '#F5EBC9', 200: '#EBD48F', 300: '#E0BC5C', 400: '#D4A537', 500: '#C08C22', 600: '#A3711A', 700: '#835718', 800: '#6C471A', 900: '#5B3B19' },
                stone:  { 50: '#FAF6EF', 100: '#F3ECE0', 200: '#E7DCCB', 300: '#D4C5AE', 400: '#8F7E66', 500: '#76685A', 600: '#5E5244', 700: '#463C32', 800: '#2F2822', 900: '#1F1A16' },
                royal:  { 50: '#F1F0FA', 100: '#E1DFF4', 200: '#C3BFE8', 300: '#9C95D6', 400: '#7469BF', 500: '#5547A6', 600: '#43378C', 700: '#362C72', 800: '#2B245A', 900: '#221D47' },
                saffronLight: '#FFF8F0',
                saffronPrimary: '#FF9933',
                saffronDeep: '#D97706',
                maroonAccent: '#831843',
                indiaGreen: '#138808',
                warmSand: '#FDFBF7',
                ivory: '#FBF7F0',
            }
        }
    }
};
