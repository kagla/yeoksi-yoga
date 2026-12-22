// 문의를 화면 이동 없이 보낸다. 실패하면 쓴 내용이 그대로 남는다.
(function () {
  var form = document.getElementById('form'), say = document.getElementById('say'), done = document.getElementById('done');
  if (!form || !window.fetch || !window.AbortController) return;
  var button = form.querySelector('button'), label = button.textContent, busy = false;

  // 같은 문의를 다시 눌러도 메일이 두 통 가지 않게 하는 표. 내용을 고치면 새로 만든다.
  function newToken() {
    var bytes = crypto.getRandomValues(new Uint8Array(16));
    form.elements.token.value = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  newToken();
  form.addEventListener('input', function () { if (!busy) newToken(); });

  function fail(message) {
    say.textContent = message + ' 쓰신 내용은 그대로 있습니다.';
    say.hidden = false;
    say.scrollIntoView({ block: 'nearest' });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;
    var body = new FormData(form), stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 80000);
    busy = true; button.disabled = true; button.textContent = '보내는 중입니다'; say.hidden = true;
    form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = true; });
    fetch(form.getAttribute('action'), { method: 'POST', body: body, headers: { Accept: 'application/json' }, signal: stop.signal })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok !== true || !data.number) { fail(data.message || '보내지 못했습니다.'); return; }
        document.getElementById('number').textContent = data.number;
        form.reset(); newToken(); form.hidden = true; done.hidden = false; done.focus();
      })
      .catch(function () { fail('접수됐는지 확인하지 못했습니다. 다시 보내기를 눌러주세요. 이미 접수됐다면 두 번 가지 않습니다.'); })
      .finally(function () {
        clearTimeout(timer); busy = false; button.disabled = false; button.textContent = say.hidden ? label : '다시 보내기';
        form.querySelectorAll('input,textarea,select').forEach(function (el) { el.disabled = false; });
      });
  });
  document.getElementById('again').addEventListener('click', function () { done.hidden = true; form.hidden = false; form.elements.name.focus(); });
})();

// 몸 상태와 시간으로 수업 찾기. 글자를 먼저 보여준 뒤에 3D를 불러오고, 문제가 생기면 사진으로 바꾼다.
(function () {
  // 몸 상태, 수업 이름, 장면에서 이어 가는 동작, 아침/낮/저녁 요일과 시각. 시간표를 바꾸면 여기도 고친다.
  var CLASSES = [
    ['어깨가 뻐근해요', '어깨 풀기', 'loose', '앉아서 팔과 옆구리를 늘입니다.', ['월, 수 오전 6:30', '화, 목 오전 10:30', '금 오후 7:30']],
    ['허리가 무거워요', '허리 돌보기', 'back', '등을 둥글게 말았다 폅니다.', ['금 오전 6:30', '월, 수 오전 10:30', '화, 목 오후 7:30']],
    ['잠이 안 와요', '잠들기 전', 'rest', '한 자세에 3분쯤 머뭅니다.', ['금 오전 10:30', '금 오전 10:30', '월~목 오후 9:00']],
    ['땀을 내고 싶어요', '땀 내기', 'move', '서서 하는 동작을 이어 갑니다.', ['화, 목 오전 6:30', '토 오전 10:30', '월, 수 오후 7:30']]
  ];
  var HOURS = [['이른 아침', 'dawn'], ['낮', 'noon'], ['저녁', 'dusk']];
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); }, canvas = $('cv'), form = $('form'), message = form.elements.message, scene = null, c = 0, h = 0, filled = '', on = false;
  function add(box, text, go) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', go); box.appendChild(b); }
  CLASSES.forEach(function (x, i) { add($('body'), x[0], function () { c = i; draw(); }); });
  HOURS.forEach(function (x, i) { add($('hour'), x[0], function () { h = i; draw(); }); });
  function draw() {
    [['body', c], ['hour', h]].forEach(function (x) { Array.from($(x[0]).children).forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === x[1])); }); });
    var x = CLASSES[c]; $('cname').textContent = x[1]; $('cwhen').textContent = x[4][h]; $('cwhat').textContent = c === 2 && h === 0 ? '아침 일찍은 없어 낮 수업을 권합니다.' : x[3];
    if (scene) { if (on) breathe(); scene.set(x[2], HOURS[h][1]); }
  }
  function breathe() { on = !on; scene.breathe(on); $('breath').classList.toggle('on', on); $('breath').setAttribute('aria-pressed', String(on)); word(on ? '들이쉬고' : '숨 맞춰 쉬기'); }
  function word(t) { $('breath').lastElementChild.textContent = t; }
  $('breath').addEventListener('click', breathe);
  $('book').addEventListener('click', function () {
    var x = CLASSES[c], text = '수업: ' + x[1] + ' (' + x[4][h] + ')\n오고 싶은 날: ';
    if (!message.value || message.value === filled) { message.value = filled = text; form.elements.kind.value = '체험 수업'; message.dispatchEvent(new Event('input', { bubbles: true })); }
    $('ask').scrollIntoView();
  });
  // 미리 채운 글에 오고 싶은 날을 적지 않으면 보내지 않는다.
  function check() { message.setCustomValidity(/오고 싶은 날:\s*$/.test(message.value) ? '오고 싶은 날을 적어 주세요.' : ''); }
  message.addEventListener('input', check); form.addEventListener('reset', function () { setTimeout(check); });
  $('pick').hidden = false; draw();   // 고르는 칸은 3D가 없어도 쓸 수 있다.
  function flat() { scene = null; $('breath').hidden = true; root.classList.remove('d3'); }
  if (!root.classList.contains('d3')) return;
  function load() {
    var font = document.fonts ? Promise.race([document.fonts.load('40px "Gowun Dodum"', '숨').catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })]) : null;
    Promise.all([import('./scene.js'), font]).then(function (all) { return all[0].start(canvas, { still: matchMedia('(prefers-reduced-motion: reduce)').matches, onLost: flat, onBreath: function (t) { if (on) word(t); } }); }).then(function (s) { scene = s; draw(); canvas.classList.add('on'); $('breath').hidden = matchMedia('(prefers-reduced-motion: reduce)').matches; }).catch(flat);
  }
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
})();

// 엑셀 파일이나 구글 시트에 적은 가격과 소식을 보여준다. 읽지 못하면 index.html 에 적힌 내용이 그대로 남는다.
(function () {
  if (!window.fetch) return;
  var last = '';
  // 시트에 적힌 글은 태그로 해석하지 않고 글자로만 넣는다.
  function add(parent, tag, text, name) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    if (name) el.className = name;
    parent.appendChild(el);
    return el;
  }
  function drawMenu(items) {
    var box = document.getElementById('ct'), groups = {}; box.textContent = '';
    items.forEach(function (item) {
      var name = item.group || '수업', list = groups['$' + name];
      if (!list) { var one = add(box, 'article'); add(one, 'h3', name); list = groups['$' + name] = add(one, 'ul'); }
      var li = add(list, 'li'), price = item.soldout ? '지금은 받지 않습니다' : /^[\d,]+$/.test(item.price) ? Number(item.price.replace(/,/g, '')).toLocaleString('ko-KR') + '원' : item.price;
      add(li, 'b', item.name); add(li, 'span', item.text, 'd'); add(li, 'span', price, 'p');
    });
  }
  function drawNews(items) {
    var section = document.getElementById('news'), box = section.querySelector('.two > div'), notice = document.getElementById('notice'), top = null;
    box.textContent = ''; section.hidden = !items.length;
    document.querySelector('header nav a[href="#news"]').hidden = !items.length;
    items.forEach(function (item) {
      var one = add(box, 'details'), head = add(one, 'summary', item.title);
      if (item.date) add(head, 'span', item.date);
      if (item.text) add(one, 'p', item.text);
      if (item.top && !top) top = { title: item.title, one: one };
    });
    notice.hidden = !top;
    if (top) { notice.textContent = top.title; notice.onclick = function () { top.one.open = true; }; }
  }
  function draw(data) {
    var now = JSON.stringify([data.menu, data.news]);
    if (now !== last) { last = now; if (data.menu) drawMenu(data.menu); if (data.news) drawNews(data.news); }
    return data;
  }
  function read(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(draw); }
  // 읽어 둔 내용을 먼저 보여준다. 구글 시트를 쓰고 1분이 지난 것이면 시트를 다시 읽는다.
  read('content.php').then(function (data) { if (data.more) return read('content.php?refresh=1'); }).catch(function () {});
})();
