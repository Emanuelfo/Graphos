/* Casa da trilha em ilustração 2D com falso 3D (cores chapadas, sem gradientes, reflexos ou sombras difusas).
   Camadas, de baixo para cima: sombra no chão, lateral escura, aro claro, face, sombra interna e faixas de luz.
   O desenho vive uma vez num sprite SVG (<symbol id="g-casa">); as cores vêm de variáveis CSS por estado (css/casa.css):
   --casa-luz (aro), --casa-topo (face), --casa-lado (lateral). Os ícones (check, cadeado) seguem a mesma linguagem:
   formas cheias, cantos arredondados e sombra dura embaixo. */
window.Graphos = window.Graphos || {};

Graphos.casa = (function () {
  var SPRITE_ID = "graphos-sprite-casa";

  var SPRITE =
    '<svg id="' + SPRITE_ID + '" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
      '<clipPath id="g-casa-aro"><rect x="5" y="4" width="90" height="74" rx="22"/></clipPath>' +
      '<clipPath id="g-casa-face"><rect x="12" y="11" width="76" height="61" rx="16"/></clipPath>' +
    '</defs>' +
    '<symbol id="g-casa" viewBox="0 0 100 100"><g transform="rotate(-4 50 52)">' +
      '<rect x="5" y="25" width="90" height="72" rx="22" fill="#000" fill-opacity=".24"/>' +
      '<rect x="5" y="17" width="90" height="74" rx="22" style="fill:var(--casa-lado)"/>' +
      '<rect x="5" y="4" width="90" height="74" rx="22" style="fill:var(--casa-luz)"/>' +
      '<rect x="12" y="11" width="76" height="61" rx="16" style="fill:var(--casa-topo)"/>' +
      '<g clip-path="url(#g-casa-face)">' +
        '<rect x="0" y="0" width="100" height="17" fill="#000" fill-opacity=".09"/>' +
        '<path fill="#fff" fill-opacity=".13" d="M10 76 38 6H56L28 76Z"/>' +
        '<path fill="#fff" fill-opacity=".13" d="M62 76 82 26H90L70 76Z"/>' +
      '</g>' +
    '</g></symbol></svg>';

  function garantirSprite() {
    if (document.getElementById(SPRITE_ID) || !document.body) return;
    document.body.insertAdjacentHTML("afterbegin", SPRITE);
  }

  function icone(tam, corpo) {
    return '<svg width="' + tam + '" height="' + tam + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + corpo + "</svg>";
  }

  return {
    svg: function () {
      garantirSprite();
      return '<svg class="casa" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#g-casa"/></svg>';
    },
    check: function (tam) {
      return icone(tam, '<path d="M5.5 12.8 10 17.3 18.8 7.4" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>');
    },
    cadeado: function (tam) {
      return icone(tam, '<path d="M7.6 11V8.2a4.4 4.4 0 0 1 8.8 0V11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="4.8" y="10.2" width="14.4" height="11" rx="3.4" fill="currentColor"/>' +
        '<circle cx="12" cy="15" r="1.7" style="fill:var(--casa-topo)"/><path d="M12 15.4v2.6" style="stroke:var(--casa-topo)" stroke-width="1.8" stroke-linecap="round"/>');
    }
  };
})();
