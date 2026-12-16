const isProduction = process.env.NODE_ENV === "production";

const config = {
  plugins: {
    "@tailwindcss/postcss": {
      base: ".",
      optimize: isProduction ? { minify: true } : false,
      transformAssetUrls: true,
    },
  },
};

export default config;
