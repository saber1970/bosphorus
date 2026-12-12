(function () {
  var D = window.DATA, P = window.PAPERS, app = document.getElementById('app');
  var SEC = 60;
  var SK = { listening: 'استماع', reading: 'قراءة', vocabulary: 'مفردات', grammar: 'قواعد', writing: 'كتابة' };
  var state = { view: 'home', si: 0, mode: 'practice', li: 0, quiz: null, timer: null, paper: null, skill: null, open: {}, fGrade: 'all', fSkill: 'all', fYear: 'all' };

  if (!Element.prototype.closest) {
    Element.prototype.closest = function (sel) {
      var el = this;
      while (el && el.nodeType === 1) {
        if (el.matches ? el.matches(sel) : (el.msMatchesSelector && el.msMatchesSelector(sel))) return el;
        el = el.parentElement;
      }
      return null;
    };
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function count(s) { return s.levels.reduce(function (n, l) { return n + l.qs.length; }, 0); }
  function total() { return D.reduce(function (n, s) { return n + count(s); }, 0); }
  function clock(s) { var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function stopTimer() { if (state.timer) { clearInterval(state.timer); state.timer = null; } }
  function pSkills(p) { var o = []; p.sections.forEach(function (s) { if (o.indexOf(s.skill) < 0) o.push(s.skill); }); if (p.writing.length && o.indexOf('writing') < 0) o.push('writing'); return o; }
  function pMarks(p) { var n = 0; p.sections.forEach(function (s) { n += s.marks; }); p.writing.forEach(function (w) { n += w.marks; }); return n; }

  function player(l) {
    var pl = document.getElementById('player');
    if (!pl) return;
    if (l && l.audio) {
      if (state.playerKey !== l.audio) {
        state.playerKey = l.audio;
        pl.innerHTML = '<div class="palabel">التسجيل الصوتي — ' + esc(l.label) + '</div><audio controls preload="none" src="audio/' + l.audio + '.mp3"></audio>';
      }
      pl.style.display = 'block';
    } else if (!l) { pl.innerHTML = ''; pl.style.display = 'none'; }
  }
  function nav() {
    var inP = state.view === 'papers' || state.view === 'paper';
    return '<div class="row"><button data-act="nav-train" class="' + (inP ? '' : 'sel') + '">التدريب</button><button data-act="nav-papers" class="' + (inP ? 'sel' : '') + '">أوراق الاختبارات</button></div>';
  }
  function head() { return '<header class="top"><h1>منصة صابر</h1><p>تدرّب على اللغة الإنجليزية للصفوف من 9 إلى 12 حسب منهج سلطنة عُمان. مجانية، بدون حساب، وتعمل بدون إنترنت.</p></header>'; }
  function foot() { return '<footer>منصة صابر مشروع تعليمي مستقل، محتواها أصلي، وليست تابعة لأي منصة أخرى. النتائج لا تُحفظ بعد إغلاق التطبيق.</footer>'; }

  function home() {
    stopTimer(); player(null);
    var h = head() + nav() + '<h2>اختر الصف</h2>';
    D.forEach(function (s, i) {
      h += '<div class="card"><h3>' + esc(s.name) + '</h3><div class="muted">' + esc(s.blurb) + '</div><div class="muted">' + count(s) + ' سؤالاً في ' + s.levels.length + ' مستويات</div><div class="row"><button class="primary" data-act="grade" data-i="' + i + '">ابدأ ' + esc(s.name) + '</button></div></div>';
    });
    h += '<h2>كيف يعمل التطبيق</h2><div class="card"><div>تدريب مع تصحيح فوري: بعد كل سؤال ترى الإجابة الصحيحة والشرح.</div><div>محاكاة اختبار: 60 ثانية لكل سؤال، درجة نهائية ومراجعة للأخطاء، بدون إظهار الإجابات أثناء الاختبار.</div><div>أوراق اختبارات كاملة على نمط الورقة الرسمية مع مفتاح إجابة وسلّم تصحيح للكتابة.</div></div>';
    h += '<div class="warn">فيه حالياً ' + total() + ' سؤالاً أصلياً و' + P.length + ' أوراق اختبار تدريبية. الأسئلة كتبناها بأنفسنا وليست من الكتب. نبنيها على عناوين الوحدات المنشورة على موقع وزارة التربية والتعليم. الصف التاسع حسب كتاب Gold Experience Oman 9A (طبعة تجريبية 2026)، والصفوف 10 إلى 12 حسب الكتب الحالية. لم يراجعها معلم المنهج بعد، فقد توجد فروق بينها وبين كتاب صفك. الفصل الثاني للصف التاسع قريباً.</div>' + foot();
    app.innerHTML = h; window.scrollTo(0, 0);
  }

  function levels() {
    stopTimer(); player(null);
    var s = D[state.si];
    var h = head() + nav() + '<header class="top"><h1>' + esc(s.name) + '</h1><p>' + esc(s.blurb) + '</p></header>';
    h += '<div class="row"><button data-act="mode" data-m="practice" class="' + (state.mode === 'practice' ? 'sel' : '') + '">تدريب مع تصحيح فوري</button><button data-act="mode" data-m="exam" class="' + (state.mode === 'exam' ? 'sel' : '') + '">محاكاة اختبار بوقت</button></div>';
    s.levels.forEach(function (l, i) {
      h += '<div class="card"><h3><span class="en">' + esc(l.label) + '</span></h3><div class="muted">' + esc(l.grades) + '، ' + l.qs.length + ' سؤالاً</div><div class="row"><button class="primary" data-act="start" data-i="' + i + '">ابدأ</button></div></div>';
    });
    h += '<div class="row"><button class="ghost" data-act="home">الرجوع للمواد</button></div>' + foot();
    app.innerHTML = h; window.scrollTo(0, 0);
  }

  function prepare(qs) {
    return shuffle(qs).map(function (q) {
      return { p: q.p, q: q.q, e: q.e, o: shuffle(q.o.map(function (t, i) { return { t: t, r: i === q.a }; })) };
    });
  }

  function startQuiz(li) {
    stopTimer();
    state.li = li;
    var l = D[state.si].levels[li];
    var items = prepare(l.qs);
    state.level = l;
    state.quiz = { items: items, idx: 0, picked: items.map(function () { return null; }), done: false, deadline: Date.now() + items.length * SEC * 1000, left: items.length * SEC };
    state.open.script = false;
    state.view = 'quiz';
    if (state.mode === 'exam') state.timer = setInterval(tick, 500);
    quiz();
  }

  function tick() {
    var z = state.quiz; if (!z || z.done) { stopTimer(); return; }
    z.left = Math.max(0, Math.ceil((z.deadline - Date.now()) / 1000));
    if (z.left <= 0) { z.done = true; stopTimer(); result(); return; }
    var el = document.getElementById('clk');
    if (el) { el.textContent = clock(z.left); el.parentNode.className = z.left <= 30 ? 'low' : ''; }
  }

  document.addEventListener('visibilitychange', function () { if (state.view === 'quiz' && state.mode === 'exam') tick(); });

  function quiz() {
    var z = state.quiz, s = D[state.si], l = s.levels[state.li];
    var it = z.items[z.idx], ch = z.picked[z.idx], practice = state.mode === 'practice', rev = practice && ch !== null, last = z.idx === z.items.length - 1;
    player(l);
    var h = nav() + '<div class="meta"><span>السؤال ' + (z.idx + 1) + ' من ' + z.items.length + '</span>' + (practice ? '<span>تدريب</span>' : '<span class="' + (z.left <= 30 ? 'low' : '') + '">الوقت المتبقي <bdi dir="ltr" id="clk">' + clock(z.left) + '</bdi></span>') + '</div>';
    h += '<div class="bar"><div class="fill" style="width:' + (((z.idx + (rev ? 1 : 0)) / z.items.length) * 100) + '%"></div></div>';
    h += '<div class="muted"><span class="en">' + esc(l.label) + '</span></div>';
    if (it.p) h += '<div class="plabel">اقرأ النص ثم أجب</div><div class="passage">' + esc(it.p) + '</div>';
    h += '<div class="q">' + esc(it.q) + '</div><div class="opts">';
    it.o.forEach(function (o, i) {
      var cls = 'opt', tag = '';
      if (rev) { if (o.r) { cls += ' right'; tag = '<span class="tag ok">صحيح</span>'; } else if (ch === i) { cls += ' wrong'; tag = '<span class="tag bad">خطأ</span>'; } }
      else if (ch === i) cls += ' sel';
      h += '<button class="' + cls + '" data-act="pick" data-i="' + i + '"><span>' + esc(o.t) + '</span>' + tag + '</button>';
    });
    h += '</div>';
    if (rev) {
      var ok = it.o[ch].r, right = it.o.filter(function (o) { return o.r; })[0].t;
      h += '<div class="expl"><b>' + (ok ? 'أحسنت' : 'الإجابة الصحيحة: <span class="en">' + esc(right) + '</span>') + '</b><div>' + esc(it.e) + '</div></div>';
    }
    h += '<div class="row">';
    if (z.idx > 0 && !practice) h += '<button data-act="prev">السابق</button>';
    h += last ? '<button class="primary" data-act="finish"' + (ch === null ? ' disabled' : '') + '>أنهِ واعرض النتيجة</button>' : '<button class="primary" data-act="next"' + (ch === null ? ' disabled' : '') + '>التالي</button>';
    if (!practice) h += '<button class="ghost" data-act="finish">أنهِ الاختبار الآن</button>';
    h += '</div><div class="row"><button class="ghost" data-act="levels">خروج</button></div>';
    app.innerHTML = h; window.scrollTo(0, 0);
  }

  function result() {
    stopTimer();
    var z = state.quiz, n = z.items.length, score = 0, un = 0;
    z.items.forEach(function (it, i) { var p = z.picked[i]; if (p === null) un++; else if (it.o[p].r) score++; });
    var pct = Math.round(score / n * 100);
    var h = nav() + '<header class="top"><div class="big">' + score + ' من ' + n + '</div><p>' + pct + '%، صحيحة ' + score + '، خاطئة ' + (n - score - un) + '، بلا إجابة ' + un + '</p><p>' + (pct >= 80 ? 'ممتاز، استمر.' : pct >= 50 ? 'جيد، راجع الأخطاء وأعد المحاولة.' : 'لا بأس، راجع الشرح وأعد المحاولة.') + '</p></header>';
    if (state.mode === 'exam' && z.left <= 0) h += '<div class="warn">انتهى الوقت وتم تسليم الاختبار تلقائياً.</div>';
    var wrong = z.items.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { var p = z.picked[x.i]; return p === null || !x.it.o[p].r; });
    if (wrong.length) {
      h += '<h2>راجع هذه الأسئلة</h2>';
      wrong.forEach(function (x) {
        var right = x.it.o.filter(function (o) { return o.r; })[0].t;
        h += '<div class="card"><div class="q">' + (x.i + 1) + '. ' + esc(x.it.q) + '</div><div>' + (z.picked[x.i] === null ? 'لم تجب. ' : '') + 'الإجابة الصحيحة: <span class="en">' + esc(right) + '</span></div><div class="muted">' + esc(x.it.e) + '</div></div>';
      });
    } else h += '<p>كل إجاباتك صحيحة.</p>';
    if (state.level && state.level.audio) {
      h += '<h2>مفتاح الإجابة</h2>';
      z.items.forEach(function (it, i) {
        var right = it.o.filter(function (o) { return o.r; })[0].t;
        h += '<div class="card"><div class="q">' + (i + 1) + '. ' + esc(it.q) + '</div><div>الإجابة الصحيحة: <span class="en">' + esc(right) + '</span></div><div class="muted">' + esc(it.e).split(' | ').join('</div><div class="muted">') + '</div></div>';
      });
      h += state.open.script ? '<div class="script"><b>نص الاستماع</b><pre>' + esc(state.level.script) + '</pre></div>' : '<div class="row"><button data-act="showscript">أظهر نص الاستماع</button></div>';
    }
    h += '<div class="row"><button class="primary" data-act="again">أعد المحاولة بترتيب جديد</button><button data-act="levels">مستوى آخر</button><button class="ghost" data-act="home">كل المواد</button></div>' + foot();
    state.view = 'result'; app.innerHTML = h; window.scrollTo(0, 0);
  }

  function papersList() {
    stopTimer(); player(null);
    var grades = [], years = [];
    P.forEach(function (p) { if (grades.indexOf(p.grade) < 0) grades.push(p.grade); if (years.indexOf(p.year) < 0) years.push(p.year); });
    grades.sort(); years.sort().reverse();
    var shown = P.filter(function (p) {
      return (state.fGrade === 'all' || p.grade === +state.fGrade) && (state.fYear === 'all' || p.year === state.fYear) && (state.fSkill === 'all' || pSkills(p).indexOf(state.fSkill) >= 0);
    });
    var h = head() + nav() + '<h2>أوراق الاختبارات</h2><div class="card"><div>أوراق تدريب كاملة على نمط ورقة الاختبار الرسمية: نفس الأقسام وتوزيع الدرجات وزمن الاختبار، والأسئلة مكتوبة من عندنا. مع كل ورقة مفتاح إجابة وسلّم تصحيح للكتابة.</div></div>';
    h += '<div class="row"><button data-act="fgrade" data-v="all" class="' + (state.fGrade === 'all' ? 'sel' : '') + '">كل الصفوف</button>';
    grades.forEach(function (g) { h += '<button data-act="fgrade" data-v="' + g + '" class="' + (state.fGrade === '' + g ? 'sel' : '') + '">الصف ' + g + '</button>'; });
    h += '</div><div class="row"><button data-act="fskill" data-v="all" class="' + (state.fSkill === 'all' ? 'sel' : '') + '">كل المهارات</button>';
    Object.keys(SK).forEach(function (k) { h += '<button data-act="fskill" data-v="' + k + '" class="' + (state.fSkill === k ? 'sel' : '') + '">' + SK[k] + '</button>'; });
    h += '</div><div class="row"><button data-act="fyear" data-v="all" class="' + (state.fYear === 'all' ? 'sel' : '') + '">كل السنوات</button>';
    years.forEach(function (y) { h += '<button data-act="fyear" data-v="' + y + '" class="' + (state.fYear === y ? 'sel' : '') + '">' + y + '</button>'; });
    h += '</div>';
    if (!shown.length) h += '<div class="warn">لا توجد ورقة بهذا الاختيار. جرّب صفاً آخر أو مهارة أخرى.</div>';
    shown.forEach(function (p, i) {
      h += '<div class="card"><h3>' + esc(p.title) + '</h3><div class="muted">الصف ' + p.grade + ' • ' + esc(p.year) + ' • ' + p.durationMin + ' دقيقة • ' + pMarks(p) + ' درجة • ' + pSkills(p).map(function (s) { return SK[s]; }).join('، ') + '</div><div class="row"><button class="primary" data-act="openpaper" data-i="' + P.indexOf(p) + '">افتح الورقة</button></div></div>';
    });
    h += foot();
    state.view = 'papers'; app.innerHTML = h; window.scrollTo(0, 0);
  }

  function paperView() {
    var p = state.paper, skill = state.skill;
    var secs = skill ? p.sections.filter(function (s) { return s.skill === skill; }) : p.sections;
    var showW = !skill || skill === 'writing';
    var marks = 0; secs.forEach(function (s) { marks += s.marks; });
    if (showW) p.writing.forEach(function (w) { marks += w.marks; });
    var h = nav() + '<header class="top"><h1>' + esc(p.title) + '</h1><p>' + esc(p.note) + '</p></header>';
    h += '<div class="meta"><span>الصف ' + p.grade + '</span><span>' + esc(p.year) + '</span><span>' + p.durationMin + ' دقيقة</span><span>' + pMarks(p) + ' درجة</span></div>';
    if (skill) h += '<div class="warn">عرض قسم واحد: ' + SK[skill] + '، ومجموع درجاته ' + marks + '.<div class="row"><button data-act="allsecs">أظهر كل أقسام الورقة</button></div></div>';
    secs.forEach(function (s) {
      h += '<div class="psec"><h3><span class="en">' + esc(s.title) + '</span></h3>';
      if (s.instructions) h += '<div class="muted">' + esc(s.instructions) + '</div>';
      if (s.skill === 'listening') h += '<div class="paudio"><div class="palabel">التسجيل الصوتي — الصف ' + p.grade + '، ' + esc(s.title) + '</div><audio controls preload="none" src="audio/' + p.id + '-' + s.id + '.mp3"></audio></div>';
      if (s.script) h += state.open['t' + s.id]
        ? '<div class="script"><b>نص الاستماع</b><pre>' + esc(s.script) + '</pre></div>'
        : '<div class="row"><button data-act="tscript" data-id="' + s.id + '">أنهيت القسم — أظهر نص الاستماع</button></div>';
      if (s.passage) h += '<div class="passage">' + (s.passage.title ? '<b>' + esc(s.passage.title) + '</b>' : '') + '<div>' + esc(s.passage.text) + '</div></div>';
      h += '<ol class="pitems">';
      s.items.forEach(function (item) {
        h += '<li><div class="pq"><span class="en">' + item.n + '. ' + esc(item.q) + '</span> <span class="pm">(' + item.marks + ')</span></div>';
        if (item.opts) h += '<div class="popts">' + item.opts.map(function (o, i) { return '<span>' + String.fromCharCode(97 + i) + ') ' + esc(o) + '</span>'; }).join('') + '</div>';
        if (state.open[s.id]) h += '<div class="pans">الإجابة: <span class="en">' + esc(item.answer) + '</span>' + (item.note ? ' — ' + esc(item.note) : '') + '</div>';
        h += '</li>';
      });
      h += '</ol><div class="row"><button data-act="key" data-id="' + s.id + '">' + (state.open[s.id] ? 'إخفاء مفتاح الإجابة' : 'أظهر مفتاح الإجابة') + '</button></div></div>';
    });
    if (showW) p.writing.forEach(function (w) {
      h += '<div class="psec"><h3>' + esc(w.title) + '</h3><div class="ptask en">' + esc(w.prompt) + '</div><div class="muted">الطول: ' + esc(w.words) + '</div><ul class="pguide">' + w.guide.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>';
      if (state.open['w' + w.n]) h += '<table class="pbands"><tbody>' + w.bands.map(function (b) { return '<tr><td class="pb">' + esc(b.band) + '</td><td class="pmk">' + esc(b.marks) + '</td><td>' + esc(b.desc) + '</td></tr>'; }).join('') + '</tbody></table>';
      h += '<div class="row"><button data-act="key" data-id="w' + w.n + '">' + (state.open['w' + w.n] ? 'إخفاء سلّم التصحيح' : 'أظهر سلّم التصحيح') + '</button></div></div>';
    });
    h += '<div class="row"><button data-act="nav-papers">أوراق أخرى</button><button class="ghost" data-act="home">التدريب</button></div>' + foot();
    state.view = 'paper'; app.innerHTML = h; window.scrollTo(0, 0);
  }

  function goBack() {
    if (state.view === 'quiz' || state.view === 'result') { state.view = 'levels'; levels(); return true; }
    if (state.view === 'levels') { state.view = 'home'; home(); return true; }
    if (state.view === 'paper') { state.skill = null; papersList(); return true; }
    if (state.view === 'papers') { state.view = 'home'; home(); return true; }
    return false;
  }
  window.goBack = goBack;

  app.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b || b.disabled) return;
    var a = b.getAttribute('data-act'), z = state.quiz;
    if (a === 'nav-train') { state.view = 'home'; home(); }
    else if (a === 'nav-papers') { state.skill = null; papersList(); }
    else if (a === 'fgrade') { state.fGrade = b.getAttribute('data-v'); papersList(); }
    else if (a === 'fskill') { state.fSkill = b.getAttribute('data-v'); papersList(); }
    else if (a === 'fyear') { state.fYear = b.getAttribute('data-v'); papersList(); }
    else if (a === 'openpaper') { state.paper = P[+b.getAttribute('data-i')]; state.skill = state.fSkill === 'all' ? null : state.fSkill; state.open = {}; paperView(); }
    else if (a === 'allsecs') { state.skill = null; paperView(); }
    else if (a === 'showscript') { state.open.script = true; result(); }
    else if (a === 'tscript') { var tid = b.getAttribute('data-id'); state.open['t' + tid] = !state.open['t' + tid]; paperView(); }
    else if (a === 'key') { var id = b.getAttribute('data-id'); state.open[id] = !state.open[id]; paperView(); }
    else if (a === 'grade') { state.si = +b.getAttribute('data-i'); state.view = 'levels'; levels(); }
    else if (a === 'home') { state.view = 'home'; home(); }
    else if (a === 'levels') { state.view = 'levels'; levels(); }
    else if (a === 'mode') { state.mode = b.getAttribute('data-m'); levels(); }
    else if (a === 'start') startQuiz(+b.getAttribute('data-i'));
    else if (a === 'again') startQuiz(state.li);
    else if (a === 'pick') { var rev = state.mode === 'practice' && z.picked[z.idx] !== null; if (!rev) { z.picked[z.idx] = +b.getAttribute('data-i'); quiz(); } }
    else if (a === 'next') { z.idx++; quiz(); }
    else if (a === 'prev') { z.idx--; quiz(); }
    else if (a === 'finish') { z.done = true; result(); }
  });

  home();
})();
