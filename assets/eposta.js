/* E-posta adresini spam botlarından gizler: adres HTML'de düz yazılmaz,
   sayfa açılınca parçalardan birleştirilir. JS kapalıysa "info [at] sudoflame.com" görünür. */
(function () {
  var a = ['info', 'sudoflame' + '.' + 'com'].join('@');
  var els = document.querySelectorAll('[data-eposta]');
  for (var i = 0; i < els.length; i++) {
    els[i].setAttribute('href', 'mai' + 'lto:' + a);
    els[i].textContent = a;
  }
})();
