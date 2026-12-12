(function () {
  try {
    var locale = localStorage.getItem('daymark_locale');
    if (locale === 'fa' || locale === 'en' || locale === 'ar' || locale === 'es') {
      var dir = locale === 'fa' || locale === 'ar' ? 'rtl' : 'ltr';
      var script = locale === 'fa' ? 'fa' : locale === 'ar' ? 'ar' : 'latin';
      document.documentElement.lang = locale;
      document.documentElement.dir = dir;
      document.documentElement.setAttribute('data-script', script);
    }
    var theme = localStorage.getItem('daymark_theme') || 'dark';
    var resolved =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme;
    document.documentElement.setAttribute('data-theme', resolved);
    if (resolved === 'dark' || resolved === 'oled') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (_) {}
})();
