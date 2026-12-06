/*
 * 表示言語の自動切替 / 표시 언어 자동 전환 / Automatic UI language
 *
 * - 対応: 日本語(ja) · 한국어(ko) · English(en)。既定は日本語(_config.yml の lang)。
 *   지원: ja · ko · en. 기본은 일본어(_config.yml의 lang).
 * - 決め方 / 결정 순서: ① ヘッダーのプルダウンで選んだ言語(localStorage bl.lang) → ② ブラウザの言語設定 → ③ 既定(ja)
 * - 切り替えるのはメニューなどの「画面の文言」だけです。記事の本文と <html lang>、タイトル、構造化データは
 *   記事が書かれた言語のまま（検索エンジンが読む内容は変わりません）。
 *   바뀌는 것은 메뉴 같은 '화면 문구'뿐입니다. 글 본문, <html lang>, 제목, 구조화 데이터는 글이 쓰인 언어 그대로입니다.
 * - 文言は各ページに埋め込まれた JSON(#i18n-data = _data/i18n.yml) から読みます。
 * - window.BLOG_UI に選ばれた言語を入れます（comments.js / stats.js が使う）。
 */
(function () {
  'use strict';

  var LANGS = ['ja', 'ko', 'en'];
  var SCRIPT = document.currentScript;
  var DEFAULT = (SCRIPT && SCRIPT.dataset && SCRIPT.dataset.defaultLang) || 'ja';
  if (LANGS.indexOf(DEFAULT) < 0) DEFAULT = 'ja';
  var KEY = 'bl.lang';

  function store(v) {
    try {
      if (v === undefined) return localStorage.getItem(KEY);
      localStorage.setItem(KEY, v);
    } catch (e) { return null; }
  }

  function detect() {
    var saved = store();
    if (saved && LANGS.indexOf(saved) >= 0) return saved;
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || navigator.userLanguage || ''];
    for (var i = 0; i < list.length; i++) {
      var c = String(list[i] || '').toLowerCase().slice(0, 2);
      if (LANGS.indexOf(c) >= 0) return c;
    }
    return DEFAULT;
  }

  var UI = detect();
  window.BLOG_UI = UI;

  var data = {};
  try { data = JSON.parse(document.getElementById('i18n-data').textContent) || {}; } catch (e) { /* 文言は静的な HTML のまま */ }
  var dict = data[UI] || {};
  var pageLang = String(document.documentElement.lang || DEFAULT).slice(0, 2);

  /* ---- 文言の差し替え（ページの言語と違うときだけ）---- */
  if (UI !== pageLang) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (n) {
      var s = dict[n.getAttribute('data-i18n')];
      if (s != null) { n.textContent = s; n.setAttribute('lang', UI); }
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-aria]'), function (n) {
      var s = dict[n.getAttribute('data-i18n-aria')];
      if (s != null) n.setAttribute('aria-label', s);
    });
  }

  /* ---- 一覧上部のタイトル部分(hero): 訪問者の言語の内容に差し替える / 목록 상단 타이틀: 방문자 언어 내용으로 교체 ---- */
  var heroEl = document.querySelector('[data-hero-auto]');
  var heroData = {};
  try { heroData = JSON.parse(document.getElementById('hero-data').textContent) || {}; } catch (e) { /* 静的な HTML のまま */ }
  if (heroEl && heroData[UI] && heroEl.getAttribute('data-hero-lang') !== UI) {
    var hd = heroData[UI];
    var put = function (sel, text) { var n = heroEl.querySelector(sel); if (n && text != null) n.textContent = text; };
    put('.hero-eyebrow', hd.eyebrow);
    put('.hero-title', hd.title);
    put('.hero-text', hd.text);
    var ul = heroEl.querySelector('.hero-topics');
    if (ul && hd.topics && hd.topics.length) {
      ul.textContent = '';
      hd.topics.forEach(function (tp) { var li = document.createElement('li'); li.textContent = tp; ul.appendChild(li); });
    }
    heroEl.setAttribute('lang', UI);
  }

  /* ---- 同じ記事の別言語版があれば、いまの表示言語のものを目立たせる ---- */
  var tr = document.querySelector('.translations');
  if (tr && UI !== pageLang) {
    var match = tr.querySelector('a[hreflang="' + UI + '"]');
    if (match) { match.classList.add('is-match'); tr.classList.add('is-suggest'); }
  }

  /* ---- プルダウン ---- */
  var sel = document.getElementById('ui-lang');
  if (sel) {
    sel.value = UI;
    sel.hidden = false;
    sel.addEventListener('change', function () {
      if (LANGS.indexOf(sel.value) < 0) return;
      store(sel.value);
      location.reload();     // コメント欄などの部品も新しい言語で描き直す
    });
  }
})();
