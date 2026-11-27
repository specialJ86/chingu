// Chingu v2 — 일반 스크립트 방식 (빌드 과정 없음)
(function () {
  'use strict';

  var C = window.CHINGU_CONFIG || {};
  var I18N = window.I18N, LANGS = window.LANGS, COUNTRIES = window.COUNTRIES, INTERESTS = window.INTERESTS, AVATAR_COLORS = window.AVATAR_COLORS;
  var REGIONS = window.REGIONS || [], KIT = window.KIT || {}, KIT_KO = window.KIT_KO || {}, romanize = window.romanize || function (x) { return x; };
  var PCOLS = 'id,nickname,country,native_lang,learning_lang,level,interests,bio,avatar_color,is_admin,is_banned';
  var GCOLS = 'id,nickname,country,avatar_color';
  var MCOLS = 'id,room_id,user_id,body,correction_of,created_at';
  var DCOLS = 'id,request_id,sender_id,body,correction_of,created_at';
  var RCOLS = 'id,from_id,to_id,note,status,created_at';
  var CCOLS = 'id,category,big,title_en,title_ko,body_en,body_ko,phrases,room_id,published,created_at';
  var CATS = ['kbeauty', 'kfood', 'kpop', 'travel', 'culture'];
  var CATCOL = { kbeauty: ['#FFF1EC', '#B4380F'], kfood: ['#ECFDF5', '#0F766E'], kpop: ['#EEF0FF', '#4338CA'], travel: ['#FEF3C7', '#92400E'], culture: ['#FCE7F3', '#BE185D'] };
  var BADGES = ['explainer', 'listener', 'ontime', 'fun', 'questions'];
  var GUARD = /(\d{3,4}[- .]?\d{3,4}[- .]?\d{3,4})|kakao|카톡|카카오톡|instagram|insta\b|인스타|whatsapp|wechat|위챗|telegram|텔레그램|snapchat|line id|라인 아이디|전화번호|번호 (좀 )?알려|phone number|your number|예뻐|예쁘|잘생|섹시|\b(sexy|cute|pretty|beautiful|hot|handsome|gorgeous)\b|go on a date|데이트|여친|남친|girlfriend|boyfriend/i;

  // ---------- 작은 도구 ----------
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var lang = (function () { try { return localStorage.getItem('chingu_lang'); } catch (e) { return null; } })() || ((navigator.language || 'en').indexOf('ko') === 0 ? 'ko' : 'en');
  function t(k) { var v = I18N[lang][k]; return v !== undefined ? v : I18N.en[k]; }
  function tt(group, k) { var g = t(group) || {}; return g[k] !== undefined ? g[k] : ((I18N.en[group] || {})[k] || k); }
  function setLang(l) { lang = l; try { localStorage.setItem('chingu_lang', l); } catch (e) {} document.documentElement.lang = l; render(); }
  function toast(m, ms) { var el = $('#toast'); el.textContent = m; clearTimeout(toast.tm); toast.tm = setTimeout(function () { el.textContent = ''; }, ms || 2800); }
  function fail(e) { if (window.console) console.error(e); toast(t('error') + (e && e.message ? ': ' + e.message : '')); }
  function langName(code) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === code) return LANGS[i][1]; return code || ''; }
  function hasKo(s) { return /[가-힣]/.test(s || ''); }
  function fmtTime(ts) {
    var d = new Date(ts), now = new Date(), loc = lang === 'ko' ? 'ko-KR' : 'en-US';
    var time = d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' });
    return d.toDateString() === now.toDateString() ? time : d.toLocaleDateString(loc, { month: 'short', day: 'numeric' }) + ' ' + time;
  }
  function speak(text) {
    try { var u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); }
    catch (e) { toast('Audio is not available on this device.'); }
  }
  function coachTip(text) {
    if (!hasKo(text)) return null;
    var s = text.trim().replace(/[\s.!?~ㅋㅎ^]+$/, '');
    if (!s || /(요|니다|니까|세요|죠|까요|습니다|다)$/.test(s) || /^(네|아니요|안녕하세요)$/.test(s) || s.length < 2) return null;
    var p = /이야$/.test(s) ? s.replace(/이야$/, '이에요') : /야$/.test(s) ? s.replace(/야$/, '예요') : s + '요';
    return t('tipCasual') + ' "' + p + '"';
  }
  var ICONS = {
    discover: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    rooms: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    travel: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    chats: '<path d="M4 5h11v8H8l-4 3z"/><path d="M15 9h5v8l-3-2h-6v-2"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    admin: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    send: '<path d="M4 12l16-8-6 16-2-7z"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 8a5 5 0 0 1 0 8"/>',
    save: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
  };
  function ic(n, s, c) { return '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="' + (c || 'currentColor') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>'; }
  function avatar(p, size) {
    p = p || {}; var s = size || 38;
    return '<span class="avatar" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.38) + 'px;background:' + esc(p.avatar_color || '#E5E7EB') + '">' + esc((p.nickname || '?').slice(0, 1).toUpperCase()) + '</span>';
  }
  function soonBtn(key, cls) { return '<button type="button" class="' + (cls || 'card soon') + '" data-a="soon" data-v="' + key + '"><span class="stack" style="gap:6px;text-align:left"><span class="tag gray">' + t('soonBadge') + '</span><b>' + esc(tt('soon', key)) + '</b></span></button>'; }

  // ---------- 상태 ----------
  var S = { view: 'loading', session: null, me: null, loadedUid: null, recovery: false, guest: false, authTab: 'login', authMsg: '', authErr: '',
    rooms: [], roomId: null, roomMsgs: [], profiles: {}, blocks: {}, requests: [], dmId: null, dmMsgs: [],
    correcting: null, reports: [], draft: '', fInterests: [], fColor: AVATAR_COLORS[0], rep: null,
    contents: [], cat: 'all', contentId: null, posts: [], replies: {}, replyTo: null,
    phrases: [], trips: [], female: false, gender: 'private', theme: 'All', regionId: null, rtab: 'course', kit: 'subway',
    adminTab: 'reports', editId: null, myGiven: {} };
  var sb = null, roomCh = null, meCh = null;

  // ---------- 시작 ----------
  function init() {
    document.documentElement.lang = lang;
    if (!window.CHINGU_CONFIG) { S.cfgErr = 'configBroken'; S.view = 'config'; render(); return; }
    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) { S.cfgErr = 'configMissing'; S.view = 'config'; render(); return; }
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(String(C.SUPABASE_URL).trim())) { S.cfgErr = 'configUrl'; S.view = 'config'; render(); return; }
    if (!window.supabase) { S.cfgErr = 'libMissing'; S.view = 'config'; render(); return; }
    sb = window.supabase.createClient(String(C.SUPABASE_URL).trim(), String(C.SUPABASE_ANON_KEY).trim());
    sb.auth.onAuthStateChange(function (ev, session) {
      if (ev === 'PASSWORD_RECOVERY') { S.recovery = true; S.session = session; S.view = 'recovery'; render(); return; }
      if (ev === 'SIGNED_OUT' || !session) {
        teardown(); S.session = null; S.me = null; S.loadedUid = null;
        if (!S.recovery) enterGuest();
        return;
      }
      S.session = session;
      if (S.loadedUid !== session.user.id) setTimeout(afterLogin, 0);
    });
    window.addEventListener('hashchange', route);
  }

  function teardown() {
    if (roomCh) { sb.removeChannel(roomCh); roomCh = null; }
    if (meCh) { sb.removeChannel(meCh); meCh = null; }
    S.rooms = []; S.roomMsgs = []; S.profiles = {}; S.blocks = {}; S.requests = []; S.dmMsgs = []; S.reports = []; S.correcting = null;
    S.posts = []; S.replies = {}; S.phrases = []; S.trips = []; S.female = false; S.gender = 'private'; S.myGiven = {};
  }

  function enterGuest() {
    S.guest = true;
    Promise.all([loadRooms(), loadContents()]).then(route).catch(function (e) { fail(e); S.view = 'auth'; render(); });
  }

  function afterLogin() {
    if (!S.session) return;
    if (S.guest) { teardown(); S.guest = false; }
    var uid = S.session.user.id;
    if (S.loadedUid === uid) return;
    S.loadedUid = uid;
    if (!S.recovery) { S.view = 'loading'; render(); }
    sb.from('profiles').select(PCOLS).eq('id', uid).maybeSingle().then(function (res) {
      if (res.error) { S.loadedUid = null; fail(res.error); return; }
      if (S.recovery) return;
      if (!res.data) { S.view = 'setup'; render(); return; }
      S.me = res.data; S.profiles[uid] = res.data;
      if (res.data.is_banned) { S.view = 'banned'; render(); return; }
      Promise.all([loadRooms(), loadBlocks(), loadRequests(), loadContents(), loadMine(), loadGender()]).then(function () {
        subscribeMe();
        route();
      }).catch(fail);
    });
  }

  function q(p) { return p.then(function (r) { if (r.error) throw r.error; return r.data; }); }
  function loadRooms() { return q(sb.from('rooms').select('id,name_en,name_ko,sort,women_only').order('sort')).then(function (d) { S.rooms = d || []; }); }
  function loadContents() { return q(sb.from('contents').select(CCOLS).order('created_at', { ascending: false })).then(function (d) { S.contents = d || []; }); }
  function loadBlocks() { return q(sb.from('blocks').select('blocked_id')).then(function (d) { S.blocks = {}; (d || []).forEach(function (b) { S.blocks[b.blocked_id] = true; }); }); }
  function loadGender() {
    return q(sb.rpc('my_gender')).then(function (g) { S.gender = g || 'private'; S.female = S.gender === 'female'; });
  }
  function loadMine() {
    return Promise.all([
      q(sb.from('saved_phrases').select('id,ko,en,created_at').order('created_at', { ascending: false })).then(function (d) { S.phrases = d || []; }),
      q(sb.from('trip_plans').select('id,region,trip_date,created_at').order('created_at', { ascending: false })).then(function (d) { S.trips = d || []; })
    ]);
  }
  function loadRequests() {
    return q(sb.from('chat_requests').select(RCOLS).order('created_at', { ascending: false })).then(function (d) {
      S.requests = d || [];
      var ids = []; S.requests.forEach(function (r) { ids.push(r.from_id, r.to_id); });
      return ensureProfiles(ids);
    });
  }
  function ensureProfiles(ids) {
    var miss = [];
    ids.forEach(function (id) { if (id && !S.profiles[id] && miss.indexOf(id) < 0) miss.push(id); });
    if (!miss.length) return Promise.resolve();
    return q(sb.from('profiles').select(S.guest ? GCOLS : PCOLS).in('id', miss)).then(function (d) { (d || []).forEach(function (p) { S.profiles[p.id] = p; }); });
  }
  function loadPosts() {
    return q(sb.from('posts').select('id,user_id,body,created_at').order('created_at', { ascending: false }).limit(30)).then(function (posts) {
      S.posts = posts || [];
      var ids = S.posts.map(function (p) { return p.id; });
      if (!ids.length) { S.replies = {}; return ensureProfiles(S.posts.map(function (p) { return p.user_id; })); }
      return q(sb.from('post_replies').select('id,post_id,user_id,body,is_correction,created_at').in('post_id', ids).order('created_at', { ascending: true })).then(function (rs) {
        S.replies = {}; (rs || []).forEach(function (r) { (S.replies[r.post_id] = S.replies[r.post_id] || []).push(r); });
        var uids = S.posts.map(function (p) { return p.user_id; }); (rs || []).forEach(function (r) { uids.push(r.user_id); });
        return ensureProfiles(uids);
      });
    });
  }
  function subscribeMe() {
    if (meCh) sb.removeChannel(meCh);
    meCh = sb.channel('me-' + S.me.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dm_messages' }, function (p) {
        var m = p.new;
        if (S.view === 'dm' && S.dmId === m.request_id) {
          if (!S.dmMsgs.some(function (x) { return x.id === m.id; })) { S.dmMsgs.push(m); renderMsgs(); }
        } else if (m.sender_id !== S.me.id) {
          var who = S.profiles[m.sender_id]; toast((who ? who.nickname : '…') + ': ' + m.body.slice(0, 40));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_requests' }, function () {
        loadRequests().then(function () { if (S.view === 'chats') render(); else updateBadges(); }).catch(fail);
      })
      .subscribe();
  }

  // ---------- 이동 ----------
  var GUEST_OK = /^(discover|content-\d+|community|rooms|room-[a-z0-9_-]+|travel|region-[a-z]+|kit|login|signup)$/;
  function route() {
    if (S.recovery) return;
    var h = (location.hash || '#discover').slice(1) || 'discover';
    if (roomCh && h.indexOf('room-') !== 0) { sb.removeChannel(roomCh); roomCh = null; }
    closeSheet();
    if (S.guest) {
      if (!GUEST_OK.test(h)) h = 'discover';
      if (h === 'login' || h === 'signup') { S.authTab = h; S.authErr = ''; S.view = 'auth'; render(); return; }
    } else if (!S.me || S.me.is_banned) return;
    S.replyTo = null;
    if (h.indexOf('room-') === 0) return openRoom(h.slice(5));
    if (h.indexOf('dm-') === 0) return openDm(parseInt(h.slice(3), 10));
    if (h.indexOf('content-edit-') === 0) { S.editId = parseInt(h.slice(13), 10); S.view = S.me && S.me.is_admin ? 'contentForm' : 'discover'; render(); return; }
    if (h === 'content-new') { S.editId = null; S.view = S.me && S.me.is_admin ? 'contentForm' : 'discover'; render(); return; }
    if (h.indexOf('content-') === 0) { S.contentId = parseInt(h.slice(8), 10); S.view = 'content'; render(); return; }
    if (h.indexOf('region-') === 0) { S.regionId = h.slice(7); S.rtab = 'course'; S.view = REGIONS.some(function (r) { return r.id === S.regionId; }) ? 'region' : 'travel'; render(); return; }
    if (h === 'community') { S.view = 'community'; render(); loadPosts().then(function () { if (S.view === 'community') render(); }).catch(fail); return; }
    if (h === 'chats') { S.view = 'chats'; render(); loadRequests().then(function () { if (S.view === 'chats') render(); }).catch(fail); return; }
    if (h === 'admin' && S.me && S.me.is_admin) { S.view = 'admin'; render(); loadReports(); return; }
    if (['rooms', 'travel', 'kit', 'me', 'edit'].indexOf(h) >= 0) { S.view = h; render(); return; }
    S.view = 'discover'; render();
    loadPosts().then(function () { if (S.view === 'discover') render(); }).catch(function () {});
  }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }

  function roomVisible(r) { return !r.women_only || S.female; }
  function openRoom(id) {
    var r = S.rooms.filter(function (x) { return x.id === id; })[0];
    if (!r || !roomVisible(r)) { go('#rooms'); return; }
    S.roomId = id; S.view = 'room'; S.correcting = null; S.roomMsgs = []; render();
    q(sb.from('room_messages').select(MCOLS).eq('room_id', id).order('created_at', { ascending: false }).limit(100)).then(function (d) {
      var list = (d || []).reverse();
      return ensureProfiles(list.map(function (m) { return m.user_id; })).then(function () {
        if (S.view === 'room' && S.roomId === id) { S.roomMsgs = list; renderMsgs(true); }
      });
    }).catch(fail);
    if (roomCh) sb.removeChannel(roomCh);
    roomCh = sb.channel('room-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: 'room_id=eq.' + id }, function (p) {
        var m = p.new;
        ensureProfiles([m.user_id]).then(function () {
          if (S.view === 'room' && S.roomId === m.room_id && !S.roomMsgs.some(function (x) { return x.id === m.id; })) { S.roomMsgs.push(m); renderMsgs(); }
        });
      })
      .subscribe();
  }
  function openDm(id) {
    var rq = S.requests.filter(function (r) { return r.id === id && r.status === 'accepted'; })[0];
    if (!rq) { go('#chats'); return; }
    S.dmId = id; S.view = 'dm'; S.correcting = null; S.dmMsgs = []; render();
    var pid = partnerOf(rq);
    q(sb.from('badges').select('badge').eq('from_id', S.me.id).eq('to_id', pid)).then(function (d) {
      S.myGiven = {}; (d || []).forEach(function (b) { S.myGiven[b.badge] = true; });
    }).catch(function () {});
    q(sb.from('dm_messages').select(DCOLS).eq('request_id', id).order('created_at', { ascending: true }).limit(500)).then(function (d) {
      if (S.view === 'dm' && S.dmId === id) { S.dmMsgs = d || []; renderMsgs(true); }
    }).catch(fail);
  }
  function partnerOf(rq) { return rq.from_id === S.me.id ? rq.to_id : rq.from_id; }
  function loadReports() {
    q(sb.from('reports').select('id,reporter_id,target_id,context,message_id,message_text,reason,details,status,created_at').eq('status', 'open').order('created_at', { ascending: false })).then(function (d) {
      S.reports = d || [];
      var ids = []; S.reports.forEach(function (x) { ids.push(x.reporter_id, x.target_id); });
      return ensureProfiles(ids);
    }).then(function () { if (S.view === 'admin') render(); }).catch(fail);
  }

  // ---------- 공통 조각 ----------
  var V = {};
  function langSwitch() {
    return '<div class="langsw" role="group" aria-label="Language"><button type="button" data-a="lang" data-v="en" class="' + (lang === 'en' ? 'on' : '') + '">EN</button><button type="button" data-a="lang" data-v="ko" class="' + (lang === 'ko' ? 'on' : '') + '">한국어</button></div>';
  }
  function backHead(href, title, extra) {
    return '<div class="between"><div class="row" style="min-width:0"><button class="icon-btn" data-go="' + href + '" aria-label="' + t('back') + '">' + ic('back', 20) + '</button><b style="font-size:15px">' + esc(title) + '</b></div>' + (extra || '') + '</div>';
  }
  function isSaved(ko) { return S.phrases.some(function (p) { return p.ko === ko; }); }
  function phraseRow(ko, en) {
    var saved = isSaved(ko);
    return '<div class="card between"><span class="stack" style="gap:2px;min-width:0"><b class="ko" style="font-size:16px">' + esc(ko) + '</b><span class="small muted">' + esc(romanize(ko)) + '</span>' + (en ? '<span class="small">' + esc(en) + '</span>' : '') + '</span>' +
      '<span class="row" style="gap:6px;flex:none"><button class="icon-btn gray" data-a="listen" data-v="' + esc(ko) + '" aria-label="' + t('listen') + '">' + ic('sound', 18) + '</button>' +
      '<button class="icon-btn ' + (saved ? 'on' : 'gray') + '" data-a="savephrase" data-ko="' + esc(ko) + '" data-en="' + esc(en || '') + '" aria-pressed="' + saved + '" aria-label="' + t('savePhrase') + '">' + ic('save', 18) + '</button></span></div>';
  }

  // ---------- 화면: 시작·로그인 ----------
  V.config = function () {
    return '<div class="authwrap"><div class="authcard">' + langSwitch() + '<div class="biglogo">Chingu<span>.</span></div><p>' + t(S.cfgErr || 'configMissing') + '</p><p class="small muted">' + esc(S.cfgErr || '') + '</p></div></div>';
  };
  V.loading = function () { return '<div class="authwrap"><p class="muted">' + t('loading') + '</p></div>'; };
  V.auth = function () {
    var body;
    if (S.authTab === 'forgot') {
      body = '<form data-f="forgot" class="stack"><label class="field"><span>' + t('email') + '</span><input class="input" type="email" name="email" required autocomplete="email"></label><button class="btn block">' + t('sendReset') + '</button><button type="button" class="link" data-a="authtab" data-v="login">' + t('back') + '</button></form>';
    } else {
      var su = S.authTab === 'signup';
      body = '<div class="seg" role="tablist"><button type="button" role="tab" aria-selected="' + !su + '" class="' + (su ? '' : 'on') + '" data-a="authtab" data-v="login">' + t('login') + '</button><button type="button" role="tab" aria-selected="' + su + '" class="' + (su ? 'on' : '') + '" data-a="authtab" data-v="signup">' + t('signup') + '</button></div>' +
        '<form data-f="auth" data-mode="' + (su ? 'signup' : 'login') + '" class="stack"><label class="field"><span>' + t('email') + '</span><input class="input" type="email" name="email" required autocomplete="email"></label>' +
        '<label class="field"><span>' + t('password') + '</span><input class="input" type="password" name="password" required minlength="8" autocomplete="' + (su ? 'new-password' : 'current-password') + '"></label>' +
        '<button class="btn block">' + (su ? t('signup') : t('login')) + '</button></form>' +
        (su ? '' : '<button type="button" class="link" data-a="authtab" data-v="forgot">' + t('forgot') + '</button>');
    }
    return '<div class="authwrap"><div class="authcard">' + (S.guest ? '<div class="between"><button type="button" class="link" data-go="#discover">← ' + t('browse') + '</button>' + langSwitch() + '</div>' : langSwitch()) +
      '<div class="biglogo">Chingu<span>.</span></div><p class="ko" style="font-size:18px;font-weight:700">한국 친구와 한국 문화를 배워요</p><p class="muted">' + t('tagline') + '</p>' + body +
      (S.authErr ? '<p class="err" role="alert">' + esc(S.authErr) + '</p>' : '') + (S.authMsg ? '<p class="ok" role="status">' + esc(S.authMsg) + '</p>' : '') + '</div></div>';
  };
  V.recovery = function () {
    return '<div class="authwrap"><div class="authcard"><div class="biglogo">Chingu<span>.</span></div><form data-f="newpw" class="stack"><label class="field"><span>' + t('newPassword') + '</span><input class="input" type="password" name="password" required minlength="8" autocomplete="new-password"></label><button class="btn block">' + t('savePassword') + '</button></form></div></div>';
  };
  V.banned = function () {
    return '<div class="authwrap"><div class="authcard"><div class="biglogo">Chingu<span>.</span></div><p>' + t('banned') + '</p>' + (C.SUPPORT_EMAIL ? '<p class="small muted">' + esc(C.SUPPORT_EMAIL) + '</p>' : '') + '<button class="btn ghost block" data-a="logout">' + t('logout') + '</button></div></div>';
  };
  function opts(list, val, ph) {
    return (ph ? '<option value="">' + esc(ph) + '</option>' : '') + list.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(v) + '"' + (v === val ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  }
  function profileForm(isSetup) {
    var p = isSetup ? { nickname: '', country: '', native_lang: '', learning_lang: lang === 'ko' ? 'en' : 'ko', level: 'beginner', interests: [], bio: '', avatar_color: AVATAR_COLORS[0] } : S.me;
    S.fInterests = (p.interests || []).slice(); S.fColor = p.avatar_color || AVATAR_COLORS[0];
    var years = []; var y = new Date().getFullYear() - 18; for (var i = y; i >= 1930; i--) years.push(String(i));
    var gsel = isSetup ? 'private' : S.gender;
    return '<form data-f="' + (isSetup ? 'setup' : 'edit') + '" class="stack">' +
      '<label class="field"><span>' + t('nickname') + '</span><input class="input" name="nickname" required minlength="2" maxlength="20" value="' + esc(p.nickname) + '" autocomplete="nickname"></label>' +
      (isSetup ? '<label class="field"><span>' + t('birthYear') + '</span><select class="input" name="birth_year" required>' + opts(years, '', t('choose')) + '</select></label>' : '') +
      '<div class="grid2"><label class="field"><span>' + t('country') + '</span><select class="input" name="country" required>' + opts(COUNTRIES, p.country, t('choose')) + '</select></label>' +
      '<label class="field"><span>' + t('level') + '</span><select class="input" name="level">' + opts([['beginner', t('beginner')], ['intermediate', t('intermediate')], ['advanced', t('advanced')]], p.level) + '</select></label></div>' +
      '<div class="grid2"><label class="field"><span>' + t('nativeLang') + '</span><select class="input" name="native_lang" required>' + opts(LANGS, p.native_lang, t('choose')) + '</select></label>' +
      '<label class="field"><span>' + t('learningLang') + '</span><select class="input" name="learning_lang" required>' + opts(LANGS, p.learning_lang, t('choose')) + '</select></label></div>' +
      '<label class="field"><span>' + t('gender') + '</span><select class="input" name="gender">' + opts(['private', 'female', 'male', 'other'].map(function (g) { return [g, tt('genders', g)]; }), gsel) + '</select><span class="small muted" style="font-weight:400">' + t('genderNote') + '</span></label>' +
      '<div class="field"><span>' + t('interests') + '</span><div class="chips">' + INTERESTS.map(function (x) { var on = S.fInterests.indexOf(x) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-a="interest" data-v="' + esc(x) + '" aria-pressed="' + on + '">' + esc(x) + '</button>'; }).join('') + '</div></div>' +
      '<label class="field"><span>' + t('bio') + '</span><textarea class="input" name="bio" maxlength="200">' + esc(p.bio) + '</textarea></label>' +
      '<div class="field"><span>' + t('avatarColor') + '</span><div class="row">' + AVATAR_COLORS.map(function (c) { var on = c === S.fColor; return '<button type="button" class="swatch' + (on ? ' on' : '') + '" style="background:' + c + '" data-a="color" data-v="' + c + '" aria-label="' + c + '" aria-pressed="' + on + '"></button>'; }).join('') + '</div></div>' +
      (isSetup ? '<div class="card stack" style="background:var(--indigo-bg);border-color:#C7D2FE"><div class="row">' + ic('shield', 22, '#4338CA') + '<b>' + t('pledgeTitle') + '</b></div><p class="small">' + t('pledgeText') + '</p><p class="small muted">' + t('publicNote') + '</p><label class="row small" style="min-height:44px"><input type="checkbox" name="pledge" required style="width:22px;height:22px;accent-color:#4338CA"> ' + t('pledgeAgree') + '</label></div>' : '') +
      '<p class="err" id="formErr" role="alert"></p><button class="btn block">' + (isSetup ? t('start') : t('save')) + '</button></form>';
  }
  V.setup = function () { return '<div class="screen"><div class="stack">' + langSwitch() + '<h1>' + t('setupTitle') + '</h1><p class="muted">' + t('setupSub') + '</p>' + profileForm(true) + '</div></div>'; };
  V.edit = function () { return '<div class="screen">' + backHead('#me', t('editProfile')) + profileForm(false) + '</div>'; };

  // ---------- 화면: 홈 (Discover) ----------
  function ctitle(c) { return lang === 'ko' && c.title_ko ? c.title_ko : c.title_en; }
  function cbody(c) { return lang === 'ko' && c.body_ko ? c.body_ko : (c.body_en || c.body_ko); }
  function guestHero() {
    return '<div class="card stack dark" style="background:var(--ink);color:#fff;border:0;padding:22px"><div class="between"><div class="biglogo" style="font-size:36px">Chingu<span>.</span></div>' + langSwitch() + '</div>' +
      '<p class="ko" style="font-size:18px;font-weight:700">한국 친구와 한국 문화를 배워요</p><p style="color:#D1D5DB">' + t('guestIntro') + '</p>' +
      '<ul style="margin:0;padding-left:18px;color:#E5E7EB;font-size:14px;line-height:1.7"><li>' + t('guestP1') + '</li><li>' + t('guestP2') + '</li><li>' + t('guestP3') + '</li></ul>' +
      '<div class="grid2"><button class="btn" data-go="#signup" style="background:#fff;color:var(--ink)">' + t('signupFree') + '</button><button class="btn ghost" data-go="#login" style="background:transparent;color:#fff;border-color:#4B5563">' + t('login') + '</button></div></div>';
  }
  function contentCard(c, hero) {
    var col = CATCOL[c.category] || CATCOL.culture;
    if (hero) return '<button class="hero" data-go="#content-' + c.id + '"><span class="hbig ko" aria-hidden="true">' + esc(c.big) + '</span><span class="small" style="letter-spacing:1.2px;font-weight:700;color:#D1D5DB">' + esc(tt('cats', c.category).toUpperCase()) + '</span><span class="htitle">' + esc(ctitle(c)) + '</span><span class="between" style="width:100%"><span></span><span class="pill">' + t('readTalk') + '</span></span></button>';
    return '<button class="ccard" data-go="#content-' + c.id + '"><span class="cbig ko" style="background:' + col[0] + ';color:' + col[1] + '">' + esc(c.big) + '</span><span class="stack" style="gap:6px;padding:12px 14px 16px;text-align:left"><span class="tag" style="background:' + col[0] + ';color:' + col[1] + '">' + esc(tt('cats', c.category)) + '</span><b style="font-size:15px;line-height:1.3">' + esc(ctitle(c)) + '</b>' + (c.published ? '' : '<span class="tag gray">' + t('draft') + '</span>') + '</span></button>';
  }
  V.discover = function () {
    var list = S.contents.filter(function (c) { return S.cat === 'all' || c.category === S.cat; });
    var cats = ['all'].concat(CATS.filter(function (k) { return S.contents.some(function (c) { return c.category === k; }); }));
    var top = S.guest ? guestHero() : '<div class="between" style="align-items:flex-start"><div class="stack" style="gap:4px"><p class="small muted" style="font-weight:600">안녕하세요 · Hello</p><h1>' + t('hello') + ', ' + esc(S.me.nickname) + '</h1><p class="muted">' + t('discoverSub') + '</p></div>' + (S.me.is_admin ? '<button class="btn sm ghost" data-go="#content-new">+ ' + t('newContent') + '</button>' : '') + '</div>';
    var posts = S.posts.slice(0, 2);
    return '<div class="screen">' + top +
      '<div class="chips" role="group" aria-label="Categories">' + cats.map(function (k) { return '<button class="chip' + (S.cat === k ? ' on' : '') + '" data-a="cat" data-v="' + k + '" aria-pressed="' + (S.cat === k) + '">' + esc(tt('cats', k)) + '</button>'; }).join('') + '</div>' +
      (list.length ? contentCard(list[0], true) + (list.length > 1 ? '<div class="grid3">' + list.slice(1).map(function (c) { return contentCard(c, false); }).join('') + '</div>' : '') : '<p class="muted small">—</p>') +
      '<div class="between"><h2>' + t('community') + '</h2><button class="link" data-go="#community">' + t('seeAll') + ' ›</button></div>' +
      '<p class="small muted" style="margin-top:-8px">' + t('communitySub') + '</p>' +
      (posts.length ? posts.map(function (p) { var u = S.profiles[p.user_id] || {}; return '<button class="card stack" data-go="#community" style="text-align:left;gap:6px"><span class="row">' + avatar(u, 28) + '<b class="small">' + esc(u.nickname || '…') + '</b></span><span class="ko">' + esc(p.body) + '</span></button>'; }).join('') : '<button class="card" data-go="#community" style="text-align:left"><span class="muted small">' + t('noPosts') + '</span></button>') +
      '<h2>' + t('morePractice') + '</h2><div class="grid3">' + ['sessions', 'voice', 'classes', 'meetups', 'comeback'].map(function (k) { return soonBtn(k); }).join('') + '</div></div>';
  };
  V.content = function () {
    var c = S.contents.filter(function (x) { return x.id === S.contentId; })[0];
    if (!c) return '<div class="screen">' + backHead('#discover', '') + '<p class="muted">—</p></div>';
    var col = CATCOL[c.category] || CATCOL.culture, room = S.rooms.filter(function (r) { return r.id === c.room_id; })[0];
    var admin = S.me && S.me.is_admin ? '<span class="row" style="gap:6px"><button class="btn sm ghost" data-go="#content-edit-' + c.id + '">' + t('edit') + '</button><button class="btn sm danger" data-a="delcontent" data-id="' + c.id + '">' + t('del') + '</button></span>' : '';
    return '<div class="screen">' + backHead('#discover', tt('cats', c.category), admin) +
      '<div class="banner" style="background:' + col[0] + '"><span class="ko" aria-hidden="true" style="color:' + col[1] + '">' + esc(c.big) + '</span></div>' +
      '<h1 style="line-height:1.25">' + esc(ctitle(c)) + '</h1>' +
      '<div class="card"><p style="white-space:pre-wrap;line-height:1.6">' + esc(cbody(c)) + '</p></div>' +
      (c.phrases && c.phrases.length ? '<h2>' + t('expressions') + '</h2>' + c.phrases.map(function (p) { return phraseRow(p.ko, p.en); }).join('') : '') +
      (room ? '<button class="btn block" data-go="#room-' + esc(room.id) + '" style="min-height:52px">' + t('talkAbout') + ' · ' + esc(roomName(room)) + '</button>' : '') + '</div>';
  };

  // ---------- 화면: 커뮤니티 ----------
  V.community = function () {
    var me = S.me ? S.me.id : null;
    var compose = S.guest ? '<div class="card between"><span class="small">' + t('guestJoin') + '</span><button class="btn sm" data-go="#signup">' + t('signupFree') + '</button></div>' :
      '<form data-f="post" class="row" style="gap:8px"><label class="vh" for="postIn">' + t('writePost') + '</label><input id="postIn" class="input" maxlength="1000" autocomplete="off" placeholder="' + esc(t('writePost')) + '"><button class="btn">' + t('post') + '</button></form>';
    return '<div class="screen">' + backHead('#discover', t('community')) + '<p class="muted small">' + t('communitySub') + '</p>' + compose +
      (S.posts.length ? S.posts.filter(function (p) { return !S.blocks[p.user_id]; }).map(function (p) {
        var u = S.profiles[p.user_id] || { nickname: '…' }, mine = p.user_id === me;
        var reps = (S.replies[p.id] || []).filter(function (r) { return !S.blocks[r.user_id]; });
        var form = S.replyTo && S.replyTo.id === p.id ? '<form data-f="reply" data-id="' + p.id + '" class="row" style="gap:8px"><input id="replyIn" class="input" maxlength="1000" autocomplete="off" placeholder="' + esc(S.replyTo.corr ? t('correctPost') : t('replyPh')) + '" aria-label="' + t('reply') + '"><button class="btn sm">' + (S.replyTo.corr ? t('correctPost') : t('reply')) + '</button></form>' : '';
        return '<article class="card stack" style="gap:8px"><div class="between"><button type="button" class="row" data-a="profile" data-uid="' + esc(p.user_id) + '" style="border:0;background:none;padding:0">' + avatar(u, 30) + '<b class="small">' + esc(u.nickname) + '</b><span class="small muted">' + esc(fmtTime(p.created_at)) + '</span></button>' +
          '<button class="more" data-a="postmenu" data-id="' + p.id + '" aria-label="More">•••</button></div>' +
          '<p class="ko" style="font-size:16px;white-space:pre-wrap">' + esc(p.body) + '</p>' +
          (hasKo(p.body) ? '<p class="small muted">' + esc(romanize(p.body)) + '</p>' : '') +
          reps.map(function (r) {
            var ru = S.profiles[r.user_id] || { nickname: '…' };
            return r.is_correction ? '<div class="corr"><span class="lbl">✓ ' + esc(ru.nickname) + ' · ' + t('correctionLbl') + '</span><span class="ko">→ <b>' + esc(r.body) + '</b></span></div>'
              : '<div class="row small" style="align-items:flex-start;gap:8px">' + avatar(ru, 22) + '<span><b>' + esc(ru.nickname) + '</b> <span class="ko">' + esc(r.body) + '</span></span></div>';
          }).join('') +
          (S.guest ? '' : '<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm ghost" data-a="replyto" data-id="' + p.id + '">' + t('reply') + '</button>' + (mine ? '' : '<button class="btn sm ghost" data-a="corrpost" data-id="' + p.id + '">✎ ' + t('correctPost') + '</button>') + '<button class="btn sm ghost" data-a="listen" data-v="' + esc(p.body) + '">' + ic('sound', 16) + ' ' + t('listen') + '</button></div>') + form + '</article>';
      }).join('') : '<p class="muted small">' + t('noPosts') + '</p>') + '</div>';
  };

  // ---------- 화면: 대화방 ----------
  function roomName(r) { return lang === 'ko' ? r.name_ko : r.name_en; }
  V.rooms = function () {
    return '<div class="screen"><h1>' + t('roomsTitle') + '</h1><div class="notice">' + ic('shield', 20, '#4338CA') + '<span>' + t('roomsSub') + (S.guest ? '' : '<br><span style="opacity:.8">' + t('publicNote') + '</span>') + '</span></div>' +
      S.rooms.map(function (r) {
        if (r.women_only && !S.female) return S.guest ? '' : '<button class="card between" data-a="womenlocked" style="width:100%;text-align:left;opacity:.8"><span class="stack" style="gap:4px"><b style="font-size:16px">' + esc(roomName(r)) + '</b><span class="small muted">' + t('womenLocked') + '</span></span>' + ic('lock', 20) + '</button>';
        return '<button class="card between" data-go="#room-' + esc(r.id) + '" style="width:100%;text-align:left"><span class="stack" style="gap:4px"><b style="font-size:16px">' + esc(roomName(r)) + (r.women_only ? ' <span class="tag" style="background:#FCE7F3;color:#BE185D">♀</span>' : '') + '</b><span class="small muted">' + esc((t('roomDesc') || {})[r.id] || '') + '</span></span><span style="color:var(--accent);font-weight:800">›</span></button>';
      }).join('') +
      '<h2>' + t('morePractice') + '</h2><div class="grid3">' + ['sessions', 'voice'].map(function (k) { return soonBtn(k); }).join('') + '</div></div>';
  };
  function corrLabel(by, of) { return lang === 'ko' ? by + '님이 ' + of + '님의 문장을 교정했어요' : by + ' corrected ' + of; }
  function msgsHTML(list, ctx) {
    var uidKey = ctx === 'room' ? 'user_id' : 'sender_id';
    var vis = list.filter(function (m) { return !S.blocks[m[uidKey]]; });
    if (!vis.length) return '<p class="muted small" style="text-align:center;padding:30px 0">' + t('noMessages') + '</p>';
    return vis.map(function (m) {
      var uid = m[uidKey], p = S.profiles[uid] || { nickname: '…' }, mine = S.me && uid === S.me.id, inner;
      if (m.correction_of) {
        var o = list.filter(function (x) { return x.id === m.correction_of; })[0];
        var op = o ? (S.profiles[o[uidKey]] || { nickname: '…' }) : null;
        inner = '<div class="corr"><span class="lbl">✓ ' + esc(corrLabel(p.nickname, op ? op.nickname : '…')) + '</span>' + (o ? '<span class="ko"><s>' + esc(o.body) + '</s></span>' : '') + '<span class="ko">→ <b>' + esc(m.body) + '</b></span></div>';
      } else inner = '<div class="bubble ko">' + esc(m.body) + '</div>';
      return '<div class="msg' + (mine ? ' mine' : '') + '"><button type="button" data-a="profile" data-uid="' + esc(uid) + '" style="border:0;background:none;padding:0" aria-label="' + esc(p.nickname) + '">' + avatar(p, 34) + '</button>' +
        '<div class="body"><span class="meta"><b>' + esc(p.nickname) + '</b>' + (p.country ? '<span>' + esc(p.country) + '</span>' : '') + '<span>' + esc(fmtTime(m.created_at)) + '</span>' +
        '<button type="button" class="more" data-a="msgmenu" data-id="' + m.id + '" data-ctx="' + ctx + '" aria-label="More">•••</button></span>' + inner + '</div></div>';
    }).join('');
  }
  function composeHTML(ctx) {
    if (S.guest) return '<div class="compose"><div class="between" style="max-width:760px;margin:0 auto"><span class="small">' + t('guestJoin') + '</span><button class="btn sm" data-go="#signup">' + t('signupFree') + '</button></div></div>';
    var c = S.correcting;
    return '<div class="compose">' + (c ? '<div class="corrbar"><span>' + t('correcting') + ': <b>' + esc(c.name) + '</b></span><button type="button" class="link" data-a="cancelcorr">' + t('cancel') + '</button></div>' : '') +
      '<form data-f="send" data-ctx="' + ctx + '"><label class="vh" for="msgIn">' + t('typeKorean') + '</label><input id="msgIn" class="input" maxlength="1000" autocomplete="off" placeholder="' + esc(t('typeKorean')) + '"><button class="icon-btn" style="background:var(--accent);color:#fff;width:48px;height:48px" aria-label="' + t('send') + '">' + ic('send', 20) + '</button></form></div>';
  }
  V.room = function () {
    var r = S.rooms.filter(function (x) { return x.id === S.roomId; })[0] || { name_en: '', name_ko: '' };
    return '<header class="chathead"><button class="icon-btn gray" data-go="#rooms" aria-label="' + t('back') + '">' + ic('back', 20) + '</button><h2>' + esc(roomName(r)) + '</h2></header>' +
      '<div class="msgs" id="msgs">' + msgsHTML(S.roomMsgs, 'room') + '</div>' + composeHTML('room');
  };
  V.dm = function () {
    var rq = S.requests.filter(function (x) { return x.id === S.dmId; })[0];
    var pid = rq ? partnerOf(rq) : null, p = S.profiles[pid] || {};
    return '<header class="chathead"><button class="icon-btn gray" data-go="#chats" aria-label="' + t('back') + '">' + ic('back', 20) + '</button>' +
      '<button type="button" class="row" data-a="profile" data-uid="' + esc(pid) + '" style="border:0;background:none;flex:1;min-width:0;text-align:left">' + avatar(p, 34) + '<h2>' + esc(p.nickname || '') + '</h2></button>' +
      '<button class="icon-btn gray" data-a="badgesheet" data-uid="' + esc(pid) + '" aria-label="' + t('giveBadge') + '">' + ic('star', 20) + '</button>' +
      '<button class="icon-btn gray" data-a="soon" data-v="video" aria-label="' + esc(tt('soon', 'video')) + '">' + ic('video', 20) + '</button></header>' +
      '<div class="msgs" id="msgs">' + (S.blocks[pid] ? '<p class="muted small" style="text-align:center">' + t('blocked') + '</p>' : msgsHTML(S.dmMsgs, 'dm')) + '</div>' + (S.blocks[pid] ? '' : composeHTML('dm'));
  };
  function personRow(uid, extra) {
    var p = S.profiles[uid] || {};
    return '<div class="card between"><button type="button" class="row" data-a="profile" data-uid="' + esc(uid) + '" style="border:0;background:none;padding:0;text-align:left;min-width:0">' + avatar(p) + '<span class="stack" style="gap:2px"><b>' + esc(p.nickname || '…') + '</b><span class="small muted">' + esc(p.country || '') + ' · ' + esc(langName(p.native_lang)) + ' → ' + esc(langName(p.learning_lang)) + '</span></span></button>' + (extra || '') + '</div>';
  }
  V.chats = function () {
    var me = S.me.id;
    var recv = S.requests.filter(function (r) { return r.to_id === me && r.status === 'pending' && !S.blocks[r.from_id]; });
    var conv = S.requests.filter(function (r) { return r.status === 'accepted' && !S.blocks[partnerOf(r)]; });
    var sent = S.requests.filter(function (r) { return r.from_id === me && r.status !== 'accepted'; });
    var h = '<div class="screen"><h1>' + t('chatsTitle') + '</h1>';
    if (recv.length) h += '<h2>' + t('received') + '</h2>' + recv.map(function (r) {
      return personRow(r.from_id, '<span class="row" style="gap:6px;flex:none"><button class="btn sm" data-a="accept" data-id="' + r.id + '">' + t('accept') + '</button><button class="btn sm ghost" data-a="decline" data-id="' + r.id + '">' + t('decline') + '</button></span>') +
        (r.note ? '<p class="small muted ko" style="margin-top:-6px;padding:0 6px">“' + esc(r.note) + '”</p>' : '');
    }).join('');
    h += '<h2>' + t('conversations') + '</h2>' + (conv.length ? conv.map(function (r) { return personRow(partnerOf(r), '<button class="btn sm" data-go="#dm-' + r.id + '">' + t('alreadyFriends') + '</button>'); }).join('') : '<p class="muted small">' + t('noChats') + '</p>');
    if (sent.length) h += '<h2>' + t('sentReq') + '</h2>' + sent.map(function (r) { return personRow(r.to_id, '<span class="small muted">' + t('waiting') + '</span>'); }).join('');
    return h + '</div>';
  };

  // ---------- 화면: 여행 ----------
  V.travel = function () {
    var themes = ['All', 'K-drama spots', 'Food', 'Nature', 'History'];
    var list = REGIONS.filter(function (r) { return S.theme === 'All' || r.themes.indexOf(S.theme) >= 0; });
    return '<div class="screen"><div class="stack" style="gap:4px"><p class="small muted" style="font-weight:600">여행 · Travel Korea</p><h1>' + t('travelTitle') + '</h1><p class="muted">' + t('travelSub') + '</p></div>' +
      '<button class="card between" data-go="#kit" style="width:100%;text-align:left;background:#ECFDF5;border-color:#A7F3D0"><span class="stack" style="gap:4px"><b style="font-size:16px">' + t('kitTitle') + '</b><span class="small" style="color:#374151">' + t('kitSub') + '</span></span><span style="color:var(--teal);font-weight:800">›</span></button>' +
      '<div class="chips" role="group" aria-label="Themes">' + themes.map(function (x) { return '<button class="chip' + (S.theme === x ? ' on' : '') + '" data-a="theme" data-v="' + esc(x) + '" aria-pressed="' + (S.theme === x) + '">' + esc(tt('themes', x)) + '</button>'; }).join('') + '</div>' +
      '<div class="rgrid">' + list.map(function (r) {
        return '<button class="rcard" data-go="#region-' + r.id + '" style="background:' + r.bg + '"><span class="ko rbig" style="color:' + r.ink + '">' + esc(r.ko) + '</span><span class="stack" style="gap:4px"><b style="font-size:16px">' + esc(r.en) + '</b><span class="small" style="color:#374151">' + esc(r.tag) + '</span><span class="small" style="color:#374151;font-weight:700">' + esc(r.days) + ' · ' + esc(r.fromSeoul) + '</span></span></button>';
      }).join('') + '</div></div>';
  };
  V.region = function () {
    var r = REGIONS.filter(function (x) { return x.id === S.regionId; })[0]; if (!r) return '';
    var tabs = [['course', t('tabCourse')], ['spots', t('tabSpots')], ['eat', t('tabEat')], ['say', t('tabSay')]], body = '';
    if (S.rtab === 'course') body = r.course.map(function (d, i) {
      return '<section class="card stack"><div class="between"><b>' + (lang === 'ko' ? (i + 1) + t('day') : t('day') + ' ' + (i + 1)) + '</b><span class="small muted">' + esc(d.title) + '</span></div><ol class="tl">' +
        d.stops.map(function (s) { return '<li><span class="small muted tlt">' + esc(s[0]) + '</span><span class="stack" style="gap:2px"><b style="font-size:14px">' + esc(s[1]) + '</b><span class="small muted">' + esc(s[2]) + '</span></span></li>'; }).join('') + '</ol></section>';
    }).join('');
    else if (S.rtab === 'spots') body = r.spots.map(function (s) { return '<div class="card stack" style="gap:4px"><div class="between"><b style="font-size:14px">' + esc(s[0]) + '</b><span class="tag" style="background:' + r.bg + ';color:' + r.ink + '">' + esc(s[2]) + '</span></div><span class="ko small muted">' + esc(s[1]) + '</span><span class="small">' + esc(s[3]) + '</span></div>'; }).join('');
    else body = (S.rtab === 'eat' ? r.eat : r.phrases).map(function (p) { return phraseRow(p[0], p[1]); }).join('');
    var trip = S.trips.filter(function (x) { return x.region === r.id; })[0];
    var tripBox = S.guest ? '' : '<section class="card stack"><b>' + t('visiting') + '</b>' +
      (trip ? '<p class="ok">✓ ' + t('tripSaved') + (trip.trip_date ? ' · ' + esc(trip.trip_date) : '') + '</p>' : '<div class="row"><label class="vh" for="tripDate">' + t('tripDate') + '</label><input id="tripDate" type="date" class="input" style="flex:1" aria-label="' + t('tripDate') + '"><button class="btn" data-a="savetrip" data-v="' + r.id + '">' + t('saveTrip') + '</button></div>') +
      soonBtn('book', 'opt') + '</section>';
    return '<div class="screen">' + backHead('#travel', t('navTravel')) +
      '<div class="banner" style="background:' + r.bg + ';justify-content:flex-end;flex-direction:column;align-items:flex-start;padding:20px"><span class="ko" aria-hidden="true" style="color:' + r.ink + ';opacity:.3;position:absolute;right:12px;top:-6px">' + esc(r.ko) + '</span><h1 style="position:relative">' + esc(r.en) + '</h1><p style="position:relative;color:#374151;font-size:14px">' + esc(r.blurb) + '</p></div>' +
      '<div class="facts">' + [[t('fromSeoul'), r.fromSeoul], [t('bestTime'), r.season], [t('stay'), r.days]].map(function (f) { return '<div class="card" style="padding:10px 12px"><p class="small muted">' + esc(f[0]) + '</p><b class="small">' + esc(f[1]) + '</b></div>'; }).join('') + '</div>' +
      '<div class="seg" role="tablist">' + tabs.map(function (x) { return '<button role="tab" aria-selected="' + (S.rtab === x[0]) + '" class="' + (S.rtab === x[0] ? 'on' : '') + '" data-a="rtab" data-v="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
      body + tripBox + '<button class="btn block" data-go="#room-travel" style="min-height:52px">' + t('askLocals') + '</button></div>';
  };
  V.kit = function () {
    var k = KIT[S.kit];
    return '<div class="screen">' + backHead('#travel', t('kitTitle')) +
      '<div class="chips" role="group">' + Object.keys(KIT).map(function (id) { return '<button class="chip' + (S.kit === id ? ' on' : '') + '" data-a="kit" data-v="' + id + '" aria-pressed="' + (S.kit === id) + '">' + esc(lang === 'ko' ? KIT_KO[id] : KIT[id].label) + '</button>'; }).join('') + '</div>' +
      k.items.map(function (it) { return phraseRow(it[0], it[1]); }).join('') + (S.kit === 'food' ? soonBtn('menu') : '') + '</div>';
  };

  // ---------- 화면: 내 정보 ----------
  V.me = function () {
    var p = S.me, bl = Object.keys(S.blocks);
    return '<div class="screen"><h1>' + t('meTitle') + '</h1>' +
      '<div class="card stack"><div class="row">' + avatar(p, 56) + '<span class="stack" style="gap:2px"><b style="font-size:18px">' + esc(p.nickname) + '</b><span class="small muted">' + esc(p.country) + '</span></span></div>' +
      '<p class="small">' + t('speaks') + ': <b>' + esc(langName(p.native_lang)) + '</b> · ' + t('learning') + ': <b>' + esc(langName(p.learning_lang)) + '</b> (' + t(p.level) + ')</p>' +
      (p.interests && p.interests.length ? '<div class="chips">' + p.interests.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      (p.bio ? '<p class="small">' + esc(p.bio) + '</p>' : '') + '<div id="myBadges"></div><button class="btn ghost" data-go="#edit">' + t('editProfile') + '</button></div>' +
      '<h2>' + t('phrasebook') + ' <span class="small muted">' + S.phrases.length + '</span></h2>' +
      (S.phrases.length ? S.phrases.map(function (x) {
        return '<div class="card between"><span class="stack" style="gap:2px;min-width:0"><b class="ko" style="font-size:16px">' + esc(x.ko) + '</b><span class="small muted">' + esc(romanize(x.ko)) + '</span>' + (x.en ? '<span class="small">' + esc(x.en) + '</span>' : '') + '</span>' +
          '<span class="row" style="gap:6px;flex:none"><button class="icon-btn gray" data-a="listen" data-v="' + esc(x.ko) + '" aria-label="' + t('listen') + '">' + ic('sound', 18) + '</button><button class="btn sm ghost" data-a="soon" data-v="pronounce">' + t('practice') + '</button><button class="btn sm ghost" data-a="delphrase" data-id="' + x.id + '" aria-label="' + t('del') + '">✕</button></span></div>';
      }).join('') : '<p class="small muted">' + t('noPhrases') + '</p>') +
      '<h2>' + t('myTrips') + '</h2>' +
      (S.trips.length ? S.trips.map(function (tr) {
        var r = REGIONS.filter(function (x) { return x.id === tr.region; })[0] || { ko: '?', en: tr.region, bg: '#eee', ink: '#333' };
        return '<div class="card between"><button type="button" class="row" data-go="#region-' + esc(tr.region) + '" style="border:0;background:none;padding:0;text-align:left"><span class="ko" style="width:46px;height:46px;border-radius:14px;background:' + r.bg + ';color:' + r.ink + ';font-weight:900;display:flex;align-items:center;justify-content:center;flex:none">' + esc(r.ko) + '</span><span class="stack" style="gap:2px"><b>' + esc(r.en) + '</b><span class="small muted">' + esc(tr.trip_date || '') + '</span></span></button><button class="btn sm ghost" data-a="deltrip" data-id="' + tr.id + '">' + t('removeTrip') + '</button></div>';
      }).join('') : '<p class="small muted">' + t('noTrips') + '</p>') +
      '<div class="grid3">' + soonBtn('passport') + soonBtn('guide') + '</div>' +
      '<div class="card between"><b>' + t('language') + '</b>' + langSwitch() + '</div>' +
      '<div class="card stack"><b>' + t('blockedUsers') + '</b>' + (bl.length ? bl.map(function (id) { var qq = S.profiles[id] || {}; return '<div class="between"><span class="row">' + avatar(qq, 30) + esc(qq.nickname || '…') + '</span><button class="btn sm ghost" data-a="unblock" data-uid="' + esc(id) + '">' + t('unblock') + '</button></div>'; }).join('') : '<p class="small muted">' + t('noneBlocked') + '</p>') + '</div>' +
      '<div class="notice">' + ic('shield', 20, '#4338CA') + '<span><b>' + t('pledgeTitle') + '</b><br>' + t('pledgeText') + '</span></div>' +
      (C.SUPPORT_EMAIL ? '<p class="small muted">' + t('deleteAccount') + ' ' + esc(C.SUPPORT_EMAIL) + '</p>' : '') +
      '<button class="btn ghost block" data-a="logout">' + t('logout') + '</button></div>';
  };
  function badgeSummary(uid, el) {
    q(sb.from('badges').select('badge').eq('to_id', uid)).then(function (d) {
      var cnt = {}; (d || []).forEach(function (b) { cnt[b.badge] = (cnt[b.badge] || 0) + 1; });
      var keys = BADGES.filter(function (k) { return cnt[k]; });
      var box = typeof el === 'string' ? $(el) : el; if (!box) return;
      box.innerHTML = keys.length ? '<div class="stack" style="gap:6px"><b class="small">' + t('badgesTitle') + '</b><div class="chips">' + keys.map(function (k) { return '<span class="tag">' + esc(tt('badgeNames', k)) + ' ×' + cnt[k] + '</span>'; }).join('') + '</div></div>' : '';
    }).catch(function () {});
  }

  // ---------- 화면: 관리자 ----------
  V.admin = function () {
    var tabs = '<div class="seg"><button class="' + (S.adminTab === 'reports' ? 'on' : '') + '" data-a="admintab" data-v="reports">' + t('adminReports') + '</button><button class="' + (S.adminTab === 'content' ? 'on' : '') + '" data-a="admintab" data-v="content">' + t('adminContent') + '</button></div>';
    if (S.adminTab === 'content') {
      return '<div class="screen"><h1>' + t('navAdmin') + '</h1>' + tabs + '<button class="btn" data-go="#content-new">+ ' + t('newContent') + '</button>' +
        S.contents.map(function (c) { return '<div class="card between"><span class="stack" style="gap:2px;min-width:0"><b>' + esc(ctitle(c)) + '</b><span class="small muted">' + esc(tt('cats', c.category)) + ' · ' + (c.published ? t('published') : t('draft')) + '</span></span><span class="row" style="gap:6px;flex:none"><button class="btn sm ghost" data-go="#content-edit-' + c.id + '">' + t('edit') + '</button><button class="btn sm danger" data-a="delcontent" data-id="' + c.id + '">' + t('del') + '</button></span></div>'; }).join('') + '</div>';
    }
    return '<div class="screen"><h1>' + t('navAdmin') + '</h1>' + tabs + (S.reports.length ? S.reports.map(function (r) {
      var tg = S.profiles[r.target_id] || {}, rp = S.profiles[r.reporter_id] || {};
      return '<div class="card stack"><div class="between"><span class="tag" style="background:var(--coral-bg);color:var(--coral-ink)">' + esc(tt('reasons', r.reason)) + '</span><span class="small muted">' + esc(fmtTime(r.created_at)) + ' · ' + esc(r.context) + '</span></div>' +
        '<p class="small">' + t('target') + ': <b>' + esc(tg.nickname || r.target_id) + '</b>' + (tg.is_banned ? ' <span class="err">(' + t('isBanned') + ')</span>' : '') + ' · ' + t('reporter') + ': ' + esc(rp.nickname || r.reporter_id) + '</p>' +
        (r.message_text ? '<div class="bubble ko" style="align-self:flex-start">' + esc(r.message_text) + '</div>' : '') + (r.details ? '<p class="small muted">' + esc(r.details) + '</p>' : '') +
        '<div class="row" style="flex-wrap:wrap"><button class="btn sm" data-a="resolve" data-id="' + r.id + '">' + t('resolve') + '</button>' +
        (tg.is_banned ? '<button class="btn sm ghost" data-a="ban" data-uid="' + esc(r.target_id) + '" data-v="0">' + t('unban') + '</button>' : '<button class="btn sm danger" data-a="ban" data-uid="' + esc(r.target_id) + '" data-v="1">' + t('ban') + '</button>') +
        (r.message_id && (r.context === 'room' || r.context === 'post') ? '<button class="btn sm ghost" data-a="admindel" data-ctx="' + r.context + '" data-id="' + r.message_id + '">' + t('del') + '</button>' : '') + '</div></div>';
    }).join('') : '<p class="muted">' + t('noReports') + '</p>') + '</div>';
  };
  V.contentForm = function () {
    var c = S.editId ? (S.contents.filter(function (x) { return x.id === S.editId; })[0] || {}) : { category: 'kbeauty', published: true, phrases: [] };
    var ph = (c.phrases || []).map(function (p) { return p.ko + ' | ' + (p.en || ''); }).join('\n');
    return '<div class="screen">' + backHead('#admin', S.editId ? t('editContent') : t('newContent')) +
      '<form data-f="content" class="stack">' +
      '<div class="grid2"><label class="field"><span>' + t('category') + '</span><select class="input" name="category">' + opts(CATS.map(function (k) { return [k, tt('cats', k)]; }), c.category) + '</select></label>' +
      '<label class="field"><span>' + t('bigText') + '</span><input class="input ko" name="big" maxlength="8" value="' + esc(c.big || '') + '"></label></div>' +
      '<label class="field"><span>' + t('titleEn') + '</span><input class="input" name="title_en" required maxlength="120" value="' + esc(c.title_en || '') + '"></label>' +
      '<label class="field"><span>' + t('titleKo') + '</span><input class="input" name="title_ko" maxlength="120" value="' + esc(c.title_ko || '') + '"></label>' +
      '<label class="field"><span>' + t('bodyEn') + '</span><textarea class="input" name="body_en" maxlength="4000" style="min-height:140px">' + esc(c.body_en || '') + '</textarea></label>' +
      '<label class="field"><span>' + t('bodyKo') + '</span><textarea class="input" name="body_ko" maxlength="4000" style="min-height:140px">' + esc(c.body_ko || '') + '</textarea></label>' +
      '<label class="field"><span>' + t('phrasesField') + '</span><textarea class="input ko" name="phrases" style="min-height:100px">' + esc(ph) + '</textarea></label>' +
      '<label class="field"><span>' + t('linkRoom') + '</span><select class="input" name="room_id">' + opts(S.rooms.filter(function (r) { return !r.women_only; }).map(function (r) { return [r.id, roomName(r)]; }), c.room_id || '', '—') + '</select></label>' +
      '<label class="row small" style="min-height:44px"><input type="checkbox" name="published" ' + (c.published !== false ? 'checked' : '') + ' style="width:22px;height:22px;accent-color:#4338CA"> ' + t('published') + '</label>' +
      '<p class="err" id="formErr"></p><button class="btn block">' + t('save') + '</button></form></div>';
  };

  // ---------- 메뉴와 그리기 ----------
  function navItems() {
    var items;
    if (S.guest) items = [['#discover', 'discover', t('navDiscover'), 0], ['#rooms', 'rooms', t('navRooms'), 0], ['#travel', 'travel', t('navTravel'), 0], ['#signup', 'me', t('signup'), 0]];
    else {
      var pend = S.requests.filter(function (r) { return S.me && r.to_id === S.me.id && r.status === 'pending' && !S.blocks[r.from_id]; }).length;
      items = [['#discover', 'discover', t('navDiscover'), 0], ['#rooms', 'rooms', t('navRooms'), 0], ['#travel', 'travel', t('navTravel'), 0], ['#chats', 'chats', t('navChats'), pend], ['#me', 'me', t('navMe'), 0]];
      if (S.me && S.me.is_admin) items.push(['#admin', 'admin', t('navAdmin'), 0]);
    }
    var active = { content: 'discover', community: 'discover', room: 'rooms', region: 'travel', kit: 'travel', dm: 'chats', edit: 'me', contentForm: 'admin', auth: 'me' }[S.view] || S.view;
    return items.map(function (it) {
      var on = active === it[1];
      return '<button class="tab' + (on ? ' on' : '') + '" data-go="' + it[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + ic(it[1], 22) + '<span>' + esc(it[2]) + '</span>' + (it[3] ? '<span class="dot">' + it[3] + '</span>' : '') + '</button>';
    }).join('');
  }
  function updateBadges() { var s = $('.side nav'); if (s) s.innerHTML = navItems(); var tb = $('.tabbar'); if (tb) tb.innerHTML = navItems(); }
  function render() {
    var app = $('#app');
    var bare = ['config', 'loading', 'auth', 'recovery', 'setup', 'banned'].indexOf(S.view) >= 0;
    if (bare) { app.innerHTML = '<main class="main">' + V[S.view]() + '</main>'; return; }
    var chat = S.view === 'room' || S.view === 'dm';
    var keep = chat && $('#msgIn') ? $('#msgIn').value : '';
    app.innerHTML = '<aside class="side"><div class="logo">Chingu<span>.</span></div><nav aria-label="Main" class="stack" style="gap:4px">' + navItems() + '</nav></aside>' +
      '<main class="main">' + V[S.view]() + (chat ? '' : '<nav class="tabbar" aria-label="Main">' + navItems() + '</nav>') + '</main>';
    if (chat) { var inp = $('#msgIn'); if (inp && keep) inp.value = keep; var box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight; }
    if (S.view === 'me') badgeSummary(S.me.id, '#myBadges');
  }
  function renderMsgs(toBottom) {
    var el = $('#msgs'); if (!el) return;
    var near = toBottom || el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    if (S.view === 'room') el.innerHTML = msgsHTML(S.roomMsgs, 'room');
    else if (S.view === 'dm') { var rq = S.requests.filter(function (x) { return x.id === S.dmId; })[0]; if (rq && !S.blocks[partnerOf(rq)]) el.innerHTML = msgsHTML(S.dmMsgs, 'dm'); }
    if (near) el.scrollTop = el.scrollHeight;
  }

  // ---------- 팝업 ----------
  function openSheet(html, label) { $('#overlay').innerHTML = '<div class="sheet-bg"><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(label || '') + '">' + html + '</div></div>'; var f = $('#overlay .sheet button, #overlay .sheet textarea'); if (f) f.focus(); }
  function closeSheet() { $('#overlay').innerHTML = ''; }
  function findMsg(ctx, id) { var l = ctx === 'room' ? S.roomMsgs : S.dmMsgs; return l.filter(function (m) { return m.id === id; })[0]; }
  function msgUid(ctx, m) { return ctx === 'room' ? m.user_id : m.sender_id; }
  function signupPrompt() { openSheet('<h2>' + t('guestJoinTitle') + '</h2><p class="small">' + t('guestJoin') + '</p><button class="btn block" data-go="#signup">' + t('signupFree') + '</button><button class="btn ghost block" data-go="#login">' + t('login') + '</button>', t('signup')); }
  function relation(uid) {
    var me = S.me.id;
    var mine = S.requests.filter(function (r) { return r.from_id === me && r.to_id === uid; })[0];
    var theirs = S.requests.filter(function (r) { return r.from_id === uid && r.to_id === me; })[0];
    if ((mine && mine.status === 'accepted') || (theirs && theirs.status === 'accepted')) return { kind: 'friends', id: (mine && mine.status === 'accepted' ? mine : theirs).id };
    if (theirs && theirs.status === 'pending') return { kind: 'theyAsked' };
    if (mine) return { kind: 'pending' };
    return { kind: 'none' };
  }
  function profileSheet(uid) {
    var p = S.profiles[uid]; if (!p) return;
    var isMe = uid === S.me.id, blocked = !!S.blocks[uid], rel = isMe ? null : relation(uid), act = '';
    if (!isMe) {
      if (!blocked) {
        if (rel.kind === 'none') act += '<button class="btn block" data-a="reqform" data-uid="' + esc(uid) + '">' + t('requestChat') + '</button>';
        else if (rel.kind === 'friends') act += '<button class="btn block" data-go="#dm-' + rel.id + '">' + t('alreadyFriends') + '</button>';
        else if (rel.kind === 'pending') act += '<button class="btn block" disabled>' + t('requestPending') + '</button>';
        else act += '<p class="small ok">' + t('theyAsked') + '</p>';
      }
      act += '<div class="grid2"><button class="btn ghost" data-a="' + (blocked ? 'unblock' : 'block') + '" data-uid="' + esc(uid) + '">' + (blocked ? t('unblock') : t('block')) + '</button><button class="btn ghost" data-a="report" data-uid="' + esc(uid) + '" data-ctx="profile">' + t('report') + '</button></div>';
    }
    openSheet('<div class="row">' + avatar(p, 60) + '<span class="stack" style="gap:2px"><b style="font-size:20px">' + esc(p.nickname) + '</b><span class="small muted">' + esc(p.country) + '</span></span></div>' +
      '<p class="small">' + t('speaks') + ': <b>' + esc(langName(p.native_lang)) + '</b> · ' + t('learning') + ': <b>' + esc(langName(p.learning_lang)) + '</b> (' + t(p.level) + ')</p>' +
      (p.interests && p.interests.length ? '<div class="chips">' + p.interests.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      (p.bio ? '<p class="small">' + esc(p.bio) + '</p>' : '') + '<div id="sheetBadges"></div>' + act + '<button class="btn ghost block" data-a="close">' + t('close') + '</button>', p.nickname);
    badgeSummary(uid, '#sheetBadges');
  }
  function reportSheet(uid, ctx, msgId, text) {
    S.rep = { uid: uid, ctx: ctx, msgId: msgId || null, text: text || '', reason: null };
    var rs = t('reasons');
    openSheet('<h2>' + t('reportTitle') + '</h2><p class="small muted">' + t('reportWhy') + '</p><div class="stack" style="gap:8px">' +
      Object.keys(rs).map(function (k) { return '<button type="button" class="opt" data-a="reason" data-v="' + k + '" aria-pressed="false">' + esc(rs[k]) + '</button>'; }).join('') + '</div>' +
      '<form data-f="report" class="stack"><label class="field"><span>' + t('reportDetails') + '</span><textarea class="input" name="details" maxlength="500"></textarea></label><p class="err" id="repErr"></p><button class="btn block">' + t('reportSend') + '</button></form>' +
      '<button class="btn ghost block" data-a="close">' + t('cancel') + '</button>', t('reportTitle'));
  }
  function badgeSheet(uid) {
    var p = S.profiles[uid] || {};
    openSheet('<h2>' + t('giveBadge') + ' · ' + esc(p.nickname || '') + '</h2><p class="small muted">' + t('badgeNote') + '</p><div class="stack" style="gap:8px">' +
      BADGES.map(function (k) { var on = !!S.myGiven[k]; return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-a="togglebadge" data-v="' + k + '" data-uid="' + esc(uid) + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '○ ') + esc(tt('badgeNames', k)) + '</button>'; }).join('') +
      '</div><button class="btn ghost block" data-a="close">' + t('close') + '</button>', t('giveBadge'));
  }
  function savePhrase(ko, en) {
    if (S.guest) { signupPrompt(); return; }
    if (isSaved(ko)) { toast(t('phraseSaved')); return; }
    q(sb.from('saved_phrases').insert({ ko: ko.slice(0, 200), en: (en || '').slice(0, 300) }).select('id,ko,en,created_at').single()).then(function (row) {
      S.phrases.unshift(row); toast(t('phraseSaved'));
      $$('[data-a="savephrase"]').forEach(function (b) { if (b.dataset.ko === ko) { b.classList.remove('gray'); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } });
    }).catch(function (e) { if (e && e.code === '23505') toast(t('phraseSaved')); else fail(e); });
  }

  // ---------- 클릭 ----------
  document.addEventListener('click', function (e) {
    if (e.target.classList && e.target.classList.contains('sheet-bg')) { closeSheet(); return; }
    var el = e.target.closest('[data-go],[data-a]'); if (!el || el.disabled) return;
    if (el.dataset.go) { e.preventDefault(); closeSheet(); go(el.dataset.go); return; }
    var a = el.dataset.a, d = el.dataset;
    if (S.guest && ['profile', 'msgmenu', 'postmenu', 'savetrip'].indexOf(a) >= 0) { signupPrompt(); return; }
    if (a === 'lang') setLang(d.v);
    else if (a === 'soon') toast(tt('soon', d.v) + ' — ' + t('soonBadge'));
    else if (a === 'authtab') { S.authTab = d.v; S.authErr = ''; S.authMsg = ''; render(); }
    else if (a === 'cat') { S.cat = d.v; render(); }
    else if (a === 'theme') { S.theme = d.v; render(); }
    else if (a === 'rtab') { S.rtab = d.v; render(); }
    else if (a === 'kit') { S.kit = d.v; render(); }
    else if (a === 'admintab') { S.adminTab = d.v; render(); }
    else if (a === 'womenlocked') toast(t('womenLocked'), 4500);
    else if (a === 'listen') speak(d.v);
    else if (a === 'savephrase') savePhrase(d.ko, d.en);
    else if (a === 'interest') {
      var i = S.fInterests.indexOf(d.v); if (i >= 0) S.fInterests.splice(i, 1); else S.fInterests.push(d.v);
      el.classList.toggle('on', i < 0); el.setAttribute('aria-pressed', String(i < 0));
    }
    else if (a === 'color') { S.fColor = d.v; $$('.swatch').forEach(function (s) { s.classList.toggle('on', s === el); s.setAttribute('aria-pressed', String(s === el)); }); }
    else if (a === 'close') closeSheet();
    else if (a === 'profile') { if (S.profiles[d.uid]) profileSheet(d.uid); }
    else if (a === 'msgmenu') {
      var ctx = d.ctx, m = findMsg(ctx, parseInt(d.id, 10)); if (!m) return;
      var uid = msgUid(ctx, m), mine = uid === S.me.id, h = '';
      h += '<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm ghost" data-a="listen" data-v="' + esc(m.body) + '">' + ic('sound', 16) + ' ' + t('listen') + '</button><button class="btn sm ghost" data-a="savephrase" data-ko="' + esc(m.body.slice(0, 200)) + '" data-en="">' + t('savePhrase') + '</button><button class="btn sm ghost" data-a="soon" data-v="translate">' + esc(tt('soon', 'translate')) + ' · ' + t('soonBadge') + '</button></div>';
      if (!mine) h += '<button class="opt" data-a="correct" data-id="' + m.id + '" data-ctx="' + ctx + '">✎ ' + t('correct') + '</button>';
      h += '<button class="opt" data-a="profile" data-uid="' + esc(uid) + '">' + t('profile') + '</button>';
      if (!mine) h += '<button class="opt" data-a="report" data-uid="' + esc(uid) + '" data-ctx="' + ctx + '" data-id="' + m.id + '">' + t('report') + '</button>';
      if (ctx === 'room' && (mine || S.me.is_admin)) h += '<button class="opt" data-a="delmsg" data-id="' + m.id + '" style="color:var(--red)">' + t('del') + '</button>';
      openSheet('<div class="bubble ko">' + esc(m.body) + '</div>' + (hasKo(m.body) ? '<p class="small muted">' + t('romanization') + ': ' + esc(romanize(m.body)) + '</p>' : '') + '<div class="stack" style="gap:8px">' + h + '</div><button class="btn ghost block" data-a="close">' + t('cancel') + '</button>', 'Message');
    }
    else if (a === 'correct') {
      var m2 = findMsg(d.ctx, parseInt(d.id, 10)); if (!m2) return; closeSheet();
      var p2 = S.profiles[msgUid(d.ctx, m2)] || {};
      S.correcting = { id: m2.id, name: p2.nickname || '' };
      var old = $('.compose'); if (old) old.outerHTML = composeHTML(d.ctx);
      var inp = $('#msgIn'); if (inp) { inp.value = m2.body; inp.focus(); }
    }
    else if (a === 'cancelcorr') { S.correcting = null; var o2 = $('.compose'); if (o2) o2.outerHTML = composeHTML(S.view); }
    else if (a === 'delmsg' || (a === 'admindel' && d.ctx !== 'post')) {
      var id = parseInt(d.id, 10);
      q(sb.from('room_messages').delete().eq('id', id)).then(function () {
        closeSheet(); toast(t('deleted'));
        S.roomMsgs = S.roomMsgs.filter(function (x) { return x.id !== id; }); if (S.view === 'room') renderMsgs();
      }).catch(fail);
    }
    else if (a === 'admindel' && d.ctx === 'post') { q(sb.from('posts').delete().eq('id', parseInt(d.id, 10))).then(function () { toast(t('deleted')); }).catch(fail); }
    else if (a === 'postmenu') {
      var pid = parseInt(d.id, 10), post = S.posts.filter(function (x) { return x.id === pid; })[0]; if (!post) return;
      var pm = post.user_id === S.me.id, hh = '';
      hh += '<button class="opt" data-a="profile" data-uid="' + esc(post.user_id) + '">' + t('profile') + '</button>';
      if (!pm) hh += '<button class="opt" data-a="report" data-uid="' + esc(post.user_id) + '" data-ctx="post" data-id="' + pid + '">' + t('report') + '</button>';
      if (pm || S.me.is_admin) hh += '<button class="opt" data-a="delpost" data-id="' + pid + '" style="color:var(--red)">' + t('del') + '</button>';
      openSheet('<p class="ko">' + esc(post.body) + '</p><div class="stack" style="gap:8px">' + hh + '</div><button class="btn ghost block" data-a="close">' + t('cancel') + '</button>', 'Post');
    }
    else if (a === 'delpost') {
      var dp = parseInt(d.id, 10);
      q(sb.from('posts').delete().eq('id', dp)).then(function () { closeSheet(); S.posts = S.posts.filter(function (x) { return x.id !== dp; }); render(); toast(t('deleted')); }).catch(fail);
    }
    else if (a === 'replyto' || a === 'corrpost') {
      var rid = parseInt(d.id, 10); S.replyTo = { id: rid, corr: a === 'corrpost' }; render();
      var ri = $('#replyIn'); if (ri) { if (a === 'corrpost') { var pp = S.posts.filter(function (x) { return x.id === rid; })[0]; ri.value = pp ? pp.body : ''; } ri.focus(); }
    }
    else if (a === 'reqform') {
      openSheet('<h2>' + t('requestChat') + '</h2><form data-f="request" data-uid="' + esc(d.uid) + '" class="stack"><label class="field"><span>' + t('requestNote') + '</span><textarea class="input" name="note" maxlength="200"></textarea></label><button class="btn block">' + t('send') + '</button></form><button class="btn ghost block" data-a="close">' + t('cancel') + '</button>', t('requestChat'));
    }
    else if (a === 'block') {
      sb.from('blocks').insert({ blocked_id: d.uid }).then(function (r) {
        if (r.error && r.error.code !== '23505') return fail(r.error);
        S.blocks[d.uid] = true; closeSheet(); toast(t('blocked'));
        if (S.view === 'room') renderMsgs(); else render();
      });
    }
    else if (a === 'unblock') {
      q(sb.from('blocks').delete().eq('blocked_id', d.uid)).then(function () { delete S.blocks[d.uid]; closeSheet(); if (S.view === 'room') renderMsgs(); else render(); }).catch(fail);
    }
    else if (a === 'report') { var mm = d.id ? (d.ctx === 'post' ? S.posts.filter(function (x) { return x.id === parseInt(d.id, 10); })[0] : findMsg(d.ctx, parseInt(d.id, 10))) : null; reportSheet(d.uid, d.ctx, mm ? mm.id : null, mm ? mm.body : ''); }
    else if (a === 'reason') { S.rep.reason = d.v; $$('.opt[data-a="reason"]').forEach(function (b) { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', String(b === el)); }); }
    else if (a === 'accept' || a === 'decline') {
      var qid = parseInt(d.id, 10);
      q(sb.from('chat_requests').update({ status: a === 'accept' ? 'accepted' : 'declined' }).eq('id', qid)).then(function () {
        return loadRequests().then(function () { if (a === 'accept') go('#dm-' + qid); else render(); });
      }).catch(fail);
    }
    else if (a === 'badgesheet') badgeSheet(d.uid);
    else if (a === 'togglebadge') {
      var on = !!S.myGiven[d.v];
      var pr = on ? sb.from('badges').delete().eq('from_id', S.me.id).eq('to_id', d.uid).eq('badge', d.v) : sb.from('badges').insert({ to_id: d.uid, badge: d.v });
      q(pr).then(function () { if (on) delete S.myGiven[d.v]; else S.myGiven[d.v] = true; badgeSheet(d.uid); }).catch(fail);
    }
    else if (a === 'savetrip') {
      var dt = ($('#tripDate') || {}).value || null;
      q(sb.from('trip_plans').insert({ region: d.v, trip_date: dt }).select('id,region,trip_date,created_at').single()).then(function (row) {
        S.trips.unshift(row); toast(t('tripSaved')); render();
      }).catch(fail);
    }
    else if (a === 'deltrip') { var tid = parseInt(d.id, 10); q(sb.from('trip_plans').delete().eq('id', tid)).then(function () { S.trips = S.trips.filter(function (x) { return x.id !== tid; }); render(); }).catch(fail); }
    else if (a === 'delphrase') { var fid = parseInt(d.id, 10); q(sb.from('saved_phrases').delete().eq('id', fid)).then(function () { S.phrases = S.phrases.filter(function (x) { return x.id !== fid; }); render(); }).catch(fail); }
    else if (a === 'delcontent') {
      openSheet('<h2>' + t('del') + '?</h2><button class="btn danger block" data-a="delcontentok" data-id="' + d.id + '">' + t('del') + '</button><button class="btn ghost block" data-a="close">' + t('cancel') + '</button>', t('del'));
    }
    else if (a === 'delcontentok') {
      var cid = parseInt(d.id, 10);
      q(sb.from('contents').delete().eq('id', cid)).then(function () { S.contents = S.contents.filter(function (x) { return x.id !== cid; }); closeSheet(); toast(t('deleted')); go('#admin'); }).catch(fail);
    }
    else if (a === 'editmsg') { closeSheet(); var mi = $('#msgIn') || $('#postIn') || $('#replyIn'); if (mi) { mi.value = S.draft; mi.focus(); } }
    else if (a === 'logout') sb.auth.signOut();
    else if (a === 'resolve') q(sb.from('reports').update({ status: 'resolved' }).eq('id', parseInt(d.id, 10))).then(loadReports).catch(fail);
    else if (a === 'ban') q(sb.rpc('admin_set_ban', { target: d.uid, banned: d.v === '1' })).then(function () { delete S.profiles[d.uid]; loadReports(); }).catch(fail);
  });

  function authErrText(m) {
    m = String(m || '');
    var map = [[/after \d+ seconds?/i, 'errWait'], [/rate limit/i, 'errRate'], [/not authorized/i, 'errNotAuthorized'], [/not confirmed/i, 'errNotConfirmed'],
      [/invalid login credentials/i, 'errInvalid'], [/already registered|already been registered/i, 'errExists'], [/password should|at least/i, 'errPassword']];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(m)) return t(map[i][1]) + ' (' + m + ')';
    return m;
  }
  function guardSheet(text) {
    S.draft = text;
    openSheet(ic('shield', 28, '#B4380F') + '<h2>' + t('guardTitle') + '</h2><p class="small">' + t('guardText') + '</p><button class="btn block" data-a="editmsg">' + t('editMsg') + '</button>', t('guardTitle'));
  }

  // ---------- 입력 양식 ----------
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, kind = f.dataset.f, fd = new FormData(f);
    var btn = f.querySelector('button:not([type="button"])');
    function busy(on) { if (btn) btn.disabled = on; }
    var redirect = location.protocol.indexOf('http') === 0 ? location.origin + location.pathname : undefined;

    if (kind === 'auth') {
      var email = String(fd.get('email')).trim(), pw = String(fd.get('password'));
      S.authErr = ''; S.authMsg = ''; busy(true);
      var p = f.dataset.mode === 'signup'
        ? sb.auth.signUp({ email: email, password: pw, options: redirect ? { emailRedirectTo: redirect } : {} })
        : sb.auth.signInWithPassword({ email: email, password: pw });
      p.then(function (r) {
        busy(false);
        if (r.error) { S.authErr = authErrText(r.error.message); render(); return; }
        if (f.dataset.mode === 'signup' && !r.data.session) { S.authMsg = t('checkEmail'); S.authTab = 'login'; render(); }
      });
    }
    else if (kind === 'forgot') {
      busy(true);
      sb.auth.resetPasswordForEmail(String(fd.get('email')).trim(), redirect ? { redirectTo: redirect } : {}).then(function (r) {
        busy(false); S.authErr = r.error ? authErrText(r.error.message) : ''; S.authMsg = r.error ? '' : t('resetSent'); render();
      });
    }
    else if (kind === 'newpw') {
      busy(true);
      sb.auth.updateUser({ password: String(fd.get('password')) }).then(function (r) {
        busy(false); if (r.error) return fail(r.error);
        toast(t('passwordSaved')); S.recovery = false; S.loadedUid = null;
        try { history.replaceState(null, '', location.pathname + '#discover'); } catch (x) {}
        afterLogin();
      });
    }
    else if (kind === 'setup' || kind === 'edit') {
      var row = {
        nickname: String(fd.get('nickname')).trim(), country: String(fd.get('country') || ''), level: String(fd.get('level')),
        native_lang: String(fd.get('native_lang')), learning_lang: String(fd.get('learning_lang')), gender: String(fd.get('gender') || 'private'),
        interests: S.fInterests.slice(), bio: String(fd.get('bio') || '').trim(), avatar_color: S.fColor
      };
      var err = $('#formErr');
      if (GUARD.test(row.nickname + ' ' + row.bio)) { err.textContent = t('guardText'); return; }
      busy(true);
      var qq;
      if (kind === 'setup') { row.id = S.session.user.id; row.birth_year = parseInt(fd.get('birth_year'), 10); qq = sb.from('profiles').insert(row); }
      else qq = sb.from('profiles').update(row).eq('id', S.me.id);
      qq.then(function (r) {
        busy(false);
        if (r.error) { err.textContent = t('error') + ': ' + r.error.message; return; }
        if (kind === 'setup') { S.loadedUid = null; location.hash = '#discover'; afterLogin(); }
        else {
          Promise.all([q(sb.from('profiles').select(PCOLS).eq('id', S.me.id).maybeSingle()), loadGender()]).then(function (res) {
            if (res[0]) { S.me = res[0]; S.profiles[S.me.id] = res[0]; }
            toast(t('saved')); go('#me');
          }).catch(fail);
        }
      });
    }
    else if (kind === 'send') {
      var inp = $('#msgIn'), text = inp.value.trim(); if (!text) return;
      if (GUARD.test(text)) { guardSheet(text); return; }
      var ctx = f.dataset.ctx, corr = S.correcting ? S.correcting.id : null;
      busy(true);
      var ins = ctx === 'room'
        ? sb.from('room_messages').insert({ room_id: S.roomId, body: text, correction_of: corr }).select(MCOLS).single()
        : sb.from('dm_messages').insert({ request_id: S.dmId, body: text, correction_of: corr }).select(DCOLS).single();
      ins.then(function (r) {
        busy(false);
        if (r.error) return fail(r.error);
        inp.value = ''; inp.focus();
        var wasCorr = !!S.correcting;
        if (S.correcting) { S.correcting = null; var bar = $('.corrbar'); if (bar) bar.remove(); }
        var list = ctx === 'room' ? S.roomMsgs : S.dmMsgs;
        if (r.data && !list.some(function (x) { return x.id === r.data.id; })) { list.push(r.data); renderMsgs(true); }
        var tip = wasCorr ? null : coachTip(text); if (tip) toast(tip, 6000);
      });
    }
    else if (kind === 'post') {
      var pi = $('#postIn'), body = pi.value.trim(); if (!body) return;
      if (GUARD.test(body)) { guardSheet(body); return; }
      busy(true);
      q(sb.from('posts').insert({ body: body }).select('id,user_id,body,created_at').single()).then(function (row) {
        busy(false); S.posts.unshift(row); render(); var tip = coachTip(body); if (tip) toast(tip, 6000);
      }).catch(function (x) { busy(false); fail(x); });
    }
    else if (kind === 'reply') {
      var ri = $('#replyIn'), rb = ri.value.trim(); if (!rb) return;
      if (GUARD.test(rb)) { guardSheet(rb); return; }
      var postId = parseInt(f.dataset.id, 10), isCorr = !!(S.replyTo && S.replyTo.corr);
      busy(true);
      q(sb.from('post_replies').insert({ post_id: postId, body: rb, is_correction: isCorr }).select('id,post_id,user_id,body,is_correction,created_at').single()).then(function (row) {
        (S.replies[postId] = S.replies[postId] || []).push(row); S.replyTo = null; render();
      }).catch(function (x) { busy(false); fail(x); });
    }
    else if (kind === 'request') {
      var note = String(fd.get('note') || '').trim();
      if (GUARD.test(note)) { toast(t('guardText')); return; }
      busy(true);
      q(sb.from('chat_requests').insert({ to_id: f.dataset.uid, note: note })).then(function () {
        closeSheet(); toast(t('requestSent')); return loadRequests();
      }).catch(function (x) { busy(false); fail(x); });
    }
    else if (kind === 'report') {
      if (!S.rep || !S.rep.reason) { $('#repErr').textContent = t('reportWhy'); return; }
      busy(true);
      q(sb.from('reports').insert({ target_id: S.rep.uid, context: S.rep.ctx, message_id: S.rep.msgId, message_text: (S.rep.text || '').slice(0, 1000), reason: S.rep.reason, details: String(fd.get('details') || '').trim() })).then(function () {
        closeSheet(); toast(t('reportThanks'));
      }).catch(function (x) { busy(false); fail(x); });
    }
    else if (kind === 'content') {
      var phrases = String(fd.get('phrases') || '').split('\n').map(function (l) { var pr = l.split('|'); return { ko: (pr[0] || '').trim(), en: (pr.slice(1).join('|') || '').trim() }; }).filter(function (x) { return x.ko; });
      var crow = { category: String(fd.get('category')), big: String(fd.get('big') || '').trim(), title_en: String(fd.get('title_en')).trim(), title_ko: String(fd.get('title_ko') || '').trim(),
        body_en: String(fd.get('body_en') || ''), body_ko: String(fd.get('body_ko') || ''), phrases: phrases, room_id: String(fd.get('room_id') || '') || null, published: !!fd.get('published') };
      busy(true);
      var cq = S.editId ? sb.from('contents').update(crow).eq('id', S.editId) : sb.from('contents').insert(crow);
      q(cq).then(loadContents).then(function () { toast(t('saved')); S.adminTab = 'content'; go('#admin'); }).catch(function (x) { busy(false); $('#formErr').textContent = t('error') + ': ' + (x.message || ''); });
    }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('#overlay').innerHTML) closeSheet(); });

  init();
})();
