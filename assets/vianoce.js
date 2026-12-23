// Mikulášska čiapka na logu a na telefóne v úvode, zmizne po 31. 12. 2026 o 23:59
(function () {
  var img = document.querySelector('.brand img');
  if (!img) return;
  var css = document.createElement('style');
  css.textContent = '.brand{position:relative}.capica{position:absolute;pointer-events:none;overflow:visible;height:auto}' +
    '.brand .capica{left:-15px;top:50%;width:45px;margin-top:-32px;transform:rotate(-14deg);transform-origin:50% 90%}' +
    '.brand:hover .capica{animation:capica .7s ease-in-out}@keyframes capica{30%{transform:rotate(-23deg)}65%{transform:rotate(-7deg)}}' +
    '.stage .phone .capica{left:-21%;top:0;width:74%;margin-top:-37%;transform:rotate(-19deg);z-index:3;filter:drop-shadow(0 8px 10px rgba(0,0,0,.28))}' +
    '@media (max-width:860px){.stage .phone .capica{left:3%;width:66%;margin-top:-36%;transform:rotate(-9deg)}}@media (max-width:600px){.brand .capica{width:40px;left:-12px;margin-top:-29px}}@media (prefers-reduced-motion:reduce){.brand:hover .capica{animation:none}}';
  document.head.appendChild(css);
  var ciapka = '<svg class="capica" viewBox="0 0 120 96" aria-hidden="true">' +
    '<path d="M20 74C22 42 40 13 66 11c20-1 35 13 40 38-9-9-17-12-24-10 7 10 11 22 12 35z" fill="#D3202B"/>' +
    '<path d="M82 39c-7 1-12 5-15 11M50 22C38 34 32 50 31 70M94 74c-1-13-5-25-12-35 7-2 15 1 24 10-3-16-10-27-19-33 5 9 5 16-5 23 5 9 6 20 5 35z" fill="#9E1220" fill-opacity=".55"/>' +
    '<g fill="#fff" stroke="#DCD6CD" stroke-width="1.5"><path d="M14 68c-7 1-9 9-5 14-1 6 6 10 11 7 5 5 12 4 15 0 5 4 12 4 16 0 5 4 12 4 16 0 5 4 12 4 16 0 5 4 13 3 15-2 7 1 11-6 8-11 3-7-2-12-8-11-4-5-11-5-15-1-5-4-12-4-16 0-5-4-12-4-16 0-5-4-12-4-16 0-6-4-17-3-21 4z"/>' +
    '<path d="M98 45c4-4 10-4 13 0 5 0 8 5 6 10 2 5-2 10-7 9-4 4-10 3-13-1-5 0-8-5-6-9-1-5 2-9 7-9z"/></g></svg>';
  img.insertAdjacentHTML('afterend', ciapka);
  var tel = document.querySelector('.stage .phone');
  if (tel) tel.insertAdjacentHTML('beforeend', ciapka);
})();
