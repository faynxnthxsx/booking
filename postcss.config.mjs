/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    '@tailwindcss/postcss': {}, // 👈 แก้ตรงนี้! เติม @ และ /postcss เข้าไป (ต้องมี Single Quote ' ' ครอบด้วยนะ)
    autoprefixer: {},
  },
};

export default config;