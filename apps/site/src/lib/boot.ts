// The one inline script of the site, run before the page paints. It marks
// that scripts run (for the scroll-in animations) and, on the English home
// page only, sends a first-time visitor whose browser speaks Portuguese or
// Spanish to their language (a choice made in the language menu wins). The
// Content Security Policy allows it by its hash (astro.config.ts).

export const BOOT_SCRIPT =
  "(function(){var d=document.documentElement;d.classList.add('js');" +
  // The sections to come in show anyway if the script that brings them in
  // never arrives (a dropped connection on a phone).
  "setTimeout(function(){if(!d.dataset.reveal)d.classList.remove('js')},5000);" +
  "if(location.pathname==='/'){var s=null;try{s=localStorage.getItem('sl-lang')}catch(e){}" +
  "if(!s){var l=((navigator.languages&&navigator.languages[0])||navigator.language||'').toLowerCase();" +
  "if(l.indexOf('pt')===0)s='pt';else if(l.indexOf('es')===0)s='es';}" +
  "if(s==='pt'||s==='es'){location.replace('/'+s+'/'+location.search+location.hash);}}})();";
