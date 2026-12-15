// Ścieżka bazowa strony, np. „/memento” dla GitHub Pages (https://<login>.github.io/memento/).
// Ustawiana przez zmienną EXPO_BASE_URL przy budowaniu; lokalnie pusta.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});
