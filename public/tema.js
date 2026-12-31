// Páginas estáticas: si en la aplicación se eligió un tema (o el dibujo a tinta, que va en claro), se aplica
// antes de pintar. Si no se eligió ninguno, manda el del sistema.
(function () {
  try {
    var saved = JSON.parse(localStorage.getItem('mapamundi:ajustes') || '{}').state || {};
    var theme = saved.layers && saved.layers.ink ? 'paper' : saved.theme;
    if (theme !== 'paper' && theme !== 'night') return;
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.content = theme === 'night' ? '#0d1520' : '#f1eadb';
    });
  } catch (e) {
    // sin almacenamiento (o ilegible): el tema del sistema
  }
})();
