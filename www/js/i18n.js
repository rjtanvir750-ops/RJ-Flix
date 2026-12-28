/* RJ Flix — i18n Engine (English default + Bangla toggle) */
window.RJI18N = (() => {
  let dict = {};

  function init(languagesData) {
    dict = languagesData || {};
    apply();
  }

  function getLang() {
    return RJDB.get().settings.language || 'en';
  }

  function t(key, fallback = '') {
    const lang = getLang();
    return (dict[lang] && dict[lang][key]) || (dict.en && dict.en[key]) || fallback || key;
  }

  function apply() {
    document.documentElement.lang = getLang();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (k) el.textContent = t(k, el.textContent);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const k = el.getAttribute('data-i18n-placeholder');
      if (k) el.placeholder = t(k, el.placeholder);
    });
  }

  function setLang(lang) {
    RJDB.updateSettings({ language: lang === 'bn' ? 'bn' : 'en' });
    apply();
  }

  return { init, t, apply, getLang, setLang };
})();
