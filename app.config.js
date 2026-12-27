// Na GitHub Pages gra leży w podfolderze /fluidia. Wszędzie indziej adres bazowy jest pusty.
module.exports = ({ config }) =>
  process.env.WEB_BASE_URL
    ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE_URL } }
    : config;
