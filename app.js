// Chingu 1차 버전 — 일반 스크립트 방식 (빌드 과정 없음)
(function () {
  'use strict';

  var C = window.CHINGU_CONFIG || {};
  var I18N = window.I18N, LANGS = window.LANGS, COUNTRIES = window.COUNTRIES, INTERESTS = window.INTERESTS, AVATAR_COLORS = window.AVATAR_COLORS;
  var PCOLS = 'id,nickname,country,native_lang,learning_lang,level,interests,bio,avatar_color,is_admin,is_banned';
  var MCOLS = 'id,room_id,user_id,body,correction_of,created_at';
  var DCOLS = 'id,request_id,sender_id,body,correction_of,created_at';
  var RCOLS = 'id,from_id,to_id,note,status,created_at';
  var GUARD = /(\d{3,4}[- .]?\d{3,4}[- .]?\d{3,4})|kakao|카톡|카카오톡|instagram|insta\b|인스타|whatsapp|wechat|위챗|telegram|텔레그램|snapchat|line id|라인 아이디|전화번호|번호 (좀 )?알려|phone number|your number|예뻐|예쁘|잘생|섹시|\b(sexy|cute|pretty|beautiful|hot|handsome|gorgeous)\b|go on a date|데이트|여친|남친|girlfriend|boyfriend/i;

  // ---------- 작은 도구 ----------
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var lang = (function () { try { return localStorage.getItem('chingu_lang'); } catch (e) { return null; } })() || ((navigator.language || 'en').indexOf('ko') === 0 ? 'ko' : 'en');
  function t(k) { var v = I18N[lang][k]; return v !== undefined ? v : I18N.en[k]; }
  function setLang(l) { lang = l; try { localStorage.setItem('chingu_lang', l); } catch (e) {} document.documentElement.lang = l; render(); }
  function toast(m) { var el = $('#toast'); el.textContent = m; clearTimeout(toast.tm); toast.tm = setTimeout(function () { el.textContent = ''; }, 2800); }
  function fail(e) { if (window.console) console.error(e); toast(t('error') + (e && e.message ? ': ' + e.message : '')); }
  function langName(code) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === code) return LANGS[i][1]; return code || ''; }
  function fmtTime(ts) {
    var d = new Date(ts), now = new Date(), loc = lang === 'ko' ? 'ko-KR' : 'en-US';
    var time = d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' });
    return d.toDateString() === now.toDateString() ? time : d.toLocaleDateString(loc, { month: 'short', day: 'numeric' }) + ' ' + time;
  }
  var ICONS = {
    rooms: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    chats: '<path d="M4 5h11v8H8l-4 3z"/><path d="M15 9h5v8l-3-2h-6v-2"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    admin: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    send: '<path d="M4 12l16-8-6 16-2-7z"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>'
  };
  function ic(n, s, c) { return '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="' + (c || 'currentColor') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>'; }
  function avatar(p, size) {
    p = p || {};
    var s = size || 38;
    return '<span class="avatar" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * 0.38) + 'px;background:' + esc(p.avatar_color || '#E5E7EB') + '">' + esc((p.nickname || '?').slice(0, 1).toUpperCase()) + '</span>';
  }

  // ---------- 상태 ----------
  var S = { view: 'loading', session: null, me: null, loadedUid: null, recovery: false, authTab: 'login', authMsg: '', authErr: '',
    rooms: [], roomId: null, roomMsgs: [], profiles: {}, blocks: {}, requests: [], dmId: null, dmMsgs: [],
    correcting: null, reports: [], draft: '', fInterests: [], fColor: AVATAR_COLORS[0], rep: null, sheetUid: null };
  var sb = null, roomCh = null, meCh = null;

  // ---------- 시작 ----------
  function init() {
    document.documentElement.lang = lang;
    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY || !window.supabase) { S.view = 'config'; render(); return; }
    sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
    sb.auth.onAuthStateChange(function (ev, session) {
      if (ev === 'PASSWORD_RECOVERY') { S.recovery = true; S.session = session; S.view = 'recovery'; render(); return; }
      if (ev === 'SIGNED_OUT' || !session) {
        teardown(); S.session = null; S.me = null; S.loadedUid = null;
        if (!S.recovery) { S.view = 'auth'; render(); }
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
  }

  function afterLogin() {
    if (!S.session) return;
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
      Promise.all([loadRooms(), loadBlocks(), loadRequests()]).then(function () {
        subscribeMe();
        route();
      }).catch(fail);
    });
  }

  function loadRooms() {
    return sb.from('rooms').select('id,name_en,name_ko,sort').order('sort').then(function (r) { if (r.error) throw r.error; S.rooms = r.data || []; });
  }
  function loadBlocks() {
    return sb.from('blocks').select('blocked_id').then(function (r) {
      if (r.error) throw r.error; S.blocks = {}; (r.data || []).forEach(function (b) { S.blocks[b.blocked_id] = true; });
    });
  }
  function loadRequests() {
    return sb.from('chat_requests').select(RCOLS).order('created_at', { ascending: false }).then(function (r) {
      if (r.error) throw r.error; S.requests = r.data || [];
      var ids = []; S.requests.forEach(function (q) { ids.push(q.from_id, q.to_id); });
      return ensureProfiles(ids);
    });
  }
  function ensureProfiles(ids) {
    var miss = [];
    ids.forEach(function (id) { if (id && !S.profiles[id] && miss.indexOf(id) < 0) miss.push(id); });
    if (!miss.length) return Promise.resolve();
    return sb.from('profiles').select(PCOLS).in('id', miss).then(function (r) {
      if (r.error) throw r.error; (r.data || []).forEach(function (p) { S.profiles[p.id] = p; });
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
        loadRequests().then(function () { if (S.view !== 'room' && S.view !== 'dm') render(); else updateBadges(); }).catch(fail);
      })
      .subscribe();
  }

  // ---------- 이동 ----------
  function route() {
    if (!S.me || S.me.is_banned || S.recovery) return;
    var h = (location.hash || '#rooms').slice(1);
    if (roomCh && h.indexOf('room-') !== 0) { sb.removeChannel(roomCh); roomCh = null; }
    closeSheet();
    if (h.indexOf('room-') === 0) return openRoom(h.slice(5));
    if (h.indexOf('dm-') === 0) return openDm(parseInt(h.slice(3), 10));
    if (h === 'chats') { S.view = 'chats'; render(); loadRequests().then(function () { if (S.view === 'chats') render(); }).catch(fail); return; }
    if (h === 'me') { S.view = 'me'; render(); return; }
    if (h === 'edit') { S.view = 'edit'; render(); return; }
    if (h === 'admin' && S.me.is_admin) { S.view = 'admin'; render(); loadReports(); return; }
    S.view = 'rooms'; render();
  }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }

  function openRoom(id) {
    if (!S.rooms.some(function (r) { return r.id === id; })) { go('#rooms'); return; }
    S.roomId = id; S.view = 'room'; S.correcting = null; S.roomMsgs = []; render();
    sb.from('room_messages').select(MCOLS).eq('room_id', id).order('created_at', { ascending: false }).limit(100).then(function (r) {
      if (r.error) throw r.error;
      var list = (r.data || []).reverse();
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
    sb.from('dm_messages').select(DCOLS).eq('request_id', id).order('created_at', { ascending: true }).limit(500).then(function (r) {
      if (r.error) throw r.error;
      if (S.view === 'dm' && S.dmId === id) { S.dmMsgs = r.data || []; renderMsgs(true); }
    }).catch(fail);
  }
  function partnerOf(rq) { return rq.from_id === S.me.id ? rq.to_id : rq.from_id; }

  function loadReports() {
    sb.from('reports').select('id,reporter_id,target_id,context,message_id,message_text,reason,details,status,created_at')
      .eq('status', 'open').order('created_at', { ascending: false }).then(function (r) {
        if (r.error) throw r.error; S.reports = r.data || [];
        var ids = []; S.reports.forEach(function (x) { ids.push(x.reporter_id, x.target_id); });
        return ensureProfiles(ids);
      }).then(function () { if (S.view === 'admin') render(); }).catch(fail);
  }

  // ---------- 화면 ----------
  var V = {};
  function langSwitch() {
    return '<div class="langsw" role="group" aria-label="Language"><button type="button" data-a="lang" data-v="en" class="' + (lang === 'en' ? 'on' : '') + '">EN</button><button type="button" data-a="lang" data-v="ko" class="' + (lang === 'ko' ? 'on' : '') + '">한국어</button></div>';
  }
  V.config = function () {
    return '<div class="authwrap"><div class="authcard">' + langSwitch() + '<div class="biglogo">Chingu<span>.</span></div><p>' + t('configMissing') + '</p><p class="small muted">config.js → SUPABASE_URL, SUPABASE_ANON_KEY</p></div></div>';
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
    return '<div class="authwrap"><div class="authcard">' + langSwitch() + '<div class="biglogo">Chingu<span>.</span></div><p class="ko" style="font-size:18px;font-weight:700">한국 친구와 한국 문화를 배워요</p><p class="muted">' + t('tagline') + '</p>' + body +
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
    return '<form data-f="' + (isSetup ? 'setup' : 'edit') + '" class="stack">' +
      '<label class="field"><span>' + t('nickname') + '</span><input class="input" name="nickname" required minlength="2" maxlength="20" value="' + esc(p.nickname) + '" autocomplete="nickname"></label>' +
      (isSetup ? '<label class="field"><span>' + t('birthYear') + '</span><select class="input" name="birth_year" required>' + opts(years, '', t('choose')) + '</select></label>' : '') +
      '<div class="grid2"><label class="field"><span>' + t('country') + '</span><select class="input" name="country" required>' + opts(COUNTRIES, p.country, t('choose')) + '</select></label>' +
      '<label class="field"><span>' + t('level') + '</span><select class="input" name="level">' + opts([['beginner', t('beginner')], ['intermediate', t('intermediate')], ['advanced', t('advanced')]], p.level) + '</select></label></div>' +
      '<div class="grid2"><label class="field"><span>' + t('nativeLang') + '</span><select class="input" name="native_lang" required>' + opts(LANGS, p.native_lang, t('choose')) + '</select></label>' +
      '<label class="field"><span>' + t('learningLang') + '</span><select class="input" name="learning_lang" required>' + opts(LANGS, p.learning_lang, t('choose')) + '</select></label></div>' +
      '<div class="field"><span>' + t('interests') + '</span><div class="chips">' + INTERESTS.map(function (x) { var on = S.fInterests.indexOf(x) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-a="interest" data-v="' + esc(x) + '" aria-pressed="' + on + '">' + esc(x) + '</button>'; }).join('') + '</div></div>' +
      '<label class="field"><span>' + t('bio') + '</span><textarea class="input" name="bio" maxlength="200">' + esc(p.bio) + '</textarea></label>' +
      '<div class="field"><span>' + t('avatarColor') + '</span><div class="row">' + AVATAR_COLORS.map(function (c) { var on = c === S.fColor; return '<button type="button" class="swatch' + (on ? ' on' : '') + '" style="background:' + c + '" data-a="color" data-v="' + c + '" aria-label="' + c + '" aria-pressed="' + on + '"></button>'; }).join('') + '</div></div>' +
      (isSetup ? '<div class="card stack" style="background:var(--indigo-bg);border-color:#C7D2FE"><div class="row">' + ic('shield', 22, '#4338CA') + '<b>' + t('pledgeTitle') + '</b></div><p class="small">' + t('pledgeText') + '</p><label class="row small" style="min-height:44px"><input type="checkbox" name="pledge" required style="width:22px;height:22px;accent-color:#4338CA"> ' + t('pledgeAgree') + '</label></div>' : '') +
      '<p class="err" id="formErr" role="alert"></p><button class="btn block">' + (isSetup ? t('start') : t('save')) + '</button></form>';
  }
  V.setup = function () {
    return '<div class="screen"><div class="stack">' + langSwitch() + '<h1>' + t('setupTitle') + '</h1><p class="muted">' + t('setupSub') + '</p>' + profileForm(true) + '</div></div>';
  };
  V.edit = function () {
    return '<div class="screen"><div class="row"><button class="icon-btn" data-go="#me" aria-label="' + t('back') + '">' + ic('back', 20) + '</button><h1>' + t('editProfile') + '</h1></div>' + profileForm(false) + '</div>';
  };
  function roomName(r) { return lang === 'ko' ? r.name_ko : r.name_en; }
  V.rooms = function () {
    return '<div class="screen"><h1>' + t('roomsTitle') + '</h1><div class="notice">' + ic('shield', 20, '#4338CA') + '<span>' + t('roomsSub') + '</span></div>' +
      S.rooms.map(function (r) {
        return '<button class="card between" data-go="#room-' + esc(r.id) + '" style="width:100%;text-align:left"><span class="stack" style="gap:4px"><b style="font-size:16px">' + esc(roomName(r)) + '</b><span class="small muted">' + esc((t('roomDesc') || {})[r.id] || '') + '</span></span><span style="color:var(--accent);font-weight:800">›</span></button>';
      }).join('') + '</div>';
  };
  function corrLabel(by, of) { return lang === 'ko' ? by + '님이 ' + of + '님의 문장을 교정했어요' : by + ' corrected ' + of; }
  function msgsHTML(list, ctx) {
    var uidKey = ctx === 'room' ? 'user_id' : 'sender_id';
    var vis = list.filter(function (m) { return !S.blocks[m[uidKey]]; });
    if (!vis.length) return '<p class="muted small" style="text-align:center;padding:30px 0">' + t('noMessages') + '</p>';
    return vis.map(function (m) {
      var uid = m[uidKey], p = S.profiles[uid] || { nickname: '…' }, mine = S.me && uid === S.me.id;
      var inner;
      if (m.correction_of) {
        var o = list.filter(function (x) { return x.id === m.correction_of; })[0];
        var op = o ? (S.profiles[o[uidKey]] || { nickname: '…' }) : null;
        inner = '<div class="corr"><span class="lbl">✓ ' + esc(corrLabel(p.nickname, op ? op.nickname : '…')) + '</span>' + (o ? '<span class="ko"><s>' + esc(o.body) + '</s></span>' : '') + '<span class="ko">→ <b>' + esc(m.body) + '</b></span></div>';
      } else {
        inner = '<div class="bubble ko">' + esc(m.body) + '</div>';
      }
      return '<div class="msg' + (mine ? ' mine' : '') + '">' +
        '<button type="button" data-a="profile" data-uid="' + esc(uid) + '" style="border:0;background:none;padding:0" aria-label="' + esc(p.nickname) + ' ' + t('profile') + '">' + avatar(p, 34) + '</button>' +
        '<div class="body"><span class="meta"><b>' + esc(p.nickname) + '</b>' + (p.country ? '<span>' + esc(p.country) + '</span>' : '') + '<span>' + esc(fmtTime(m.created_at)) + '</span>' +
        '<button type="button" class="more" data-a="msgmenu" data-id="' + m.id + '" data-ctx="' + ctx + '" aria-label="More">•••</button></span>' + inner + '</div></div>';
    }).join('');
  }
  function composeHTML(ctx) {
    var c = S.correcting;
    return '<div class="compose">' + (c ? '<div class="corrbar"><span>' + t('correcting') + ': <b>' + esc(c.name) + '</b></span><button type="button" class="link" data-a="cancelcorr">' + t('cancel') + '</button></div>' : '') +
      '<form data-f="send" data-ctx="' + ctx + '"><label class="vh" for="msgIn">' + t('typeKorean') + '</label><input id="msgIn" class="input" maxlength="1000" autocomplete="off" placeholder="' + esc(t('typeKorean')) + '"><button class="icon-btn" style="background:var(--accent);color:#fff;width:48px;height:48px" aria-label="' + t('send') + '">' + ic('send', 20) + '</button></form></div>';
  }
  V.room = function () {
    var r = S.rooms.filter(function (x) { return x.id === S.roomId; })[0] || { name_en: '', name_ko: '' };
    return '<header class="chathead"><button class="icon-btn" style="background:var(--bg)" data-go="#rooms" aria-label="' + t('back') + '">' + ic('back', 20) + '</button><h2>' + esc(roomName(r)) + '</h2></header>' +
      '<div class="msgs" id="msgs">' + msgsHTML(S.roomMsgs, 'room') + '</div>' + composeHTML('room');
  };
  V.dm = function () {
    var rq = S.requests.filter(function (x) { return x.id === S.dmId; })[0];
    var pid = rq ? partnerOf(rq) : null, p = S.profiles[pid] || {};
    return '<header class="chathead"><button class="icon-btn" style="background:var(--bg)" data-go="#chats" aria-label="' + t('back') + '">' + ic('back', 20) + '</button>' +
      '<button type="button" class="row" data-a="profile" data-uid="' + esc(pid) + '" style="border:0;background:none;flex:1;min-width:0;text-align:left">' + avatar(p, 34) + '<h2>' + esc(p.nickname || '') + '</h2></button></header>' +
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
  V.me = function () {
    var p = S.me, bl = Object.keys(S.blocks);
    return '<div class="screen"><h1>' + t('meTitle') + '</h1>' +
      '<div class="card stack"><div class="row">' + avatar(p, 56) + '<span class="stack" style="gap:2px"><b style="font-size:18px">' + esc(p.nickname) + '</b><span class="small muted">' + esc(p.country) + '</span></span></div>' +
      '<p class="small">' + t('speaks') + ': <b>' + esc(langName(p.native_lang)) + '</b> · ' + t('learning') + ': <b>' + esc(langName(p.learning_lang)) + '</b> (' + t(p.level) + ')</p>' +
      (p.interests && p.interests.length ? '<div class="chips">' + p.interests.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      (p.bio ? '<p class="small">' + esc(p.bio) + '</p>' : '') + '<button class="btn ghost" data-go="#edit">' + t('editProfile') + '</button></div>' +
      '<div class="card between"><b>' + t('language') + '</b>' + langSwitch() + '</div>' +
      '<div class="card stack"><b>' + t('blockedUsers') + '</b>' + (bl.length ? bl.map(function (id) { var q = S.profiles[id] || {}; return '<div class="between"><span class="row">' + avatar(q, 30) + esc(q.nickname || '…') + '</span><button class="btn sm ghost" data-a="unblock" data-uid="' + esc(id) + '">' + t('unblock') + '</button></div>'; }).join('') : '<p class="small muted">' + t('noneBlocked') + '</p>') + '</div>' +
      '<div class="notice">' + ic('shield', 20, '#4338CA') + '<span><b>' + t('pledgeTitle') + '</b><br>' + t('pledgeText') + '</span></div>' +
      (C.SUPPORT_EMAIL ? '<p class="small muted">' + t('deleteAccount') + ' ' + esc(C.SUPPORT_EMAIL) + '</p>' : '') +
      '<button class="btn ghost block" data-a="logout">' + t('logout') + '</button></div>';
  };
  V.admin = function () {
    return '<div class="screen"><h1>' + t('adminTitle') + '</h1>' + (S.reports.length ? S.reports.map(function (r) {
      var tg = S.profiles[r.target_id] || {}, rp = S.profiles[r.reporter_id] || {};
      return '<div class="card stack"><div class="between"><span class="tag" style="background:var(--coral-bg);color:var(--coral-ink)">' + esc((t('reasons') || {})[r.reason] || r.reason) + '</span><span class="small muted">' + esc(fmtTime(r.created_at)) + ' · ' + esc(r.context) + '</span></div>' +
        '<p class="small">' + t('target') + ': <b>' + esc(tg.nickname || r.target_id) + '</b>' + (tg.is_banned ? ' <span class="err">(' + t('isBanned') + ')</span>' : '') + ' · ' + t('reporter') + ': ' + esc(rp.nickname || r.reporter_id) + '</p>' +
        (r.message_text ? '<div class="bubble ko" style="align-self:flex-start">' + esc(r.message_text) + '</div>' : '') + (r.details ? '<p class="small muted">' + esc(r.details) + '</p>' : '') +
        '<div class="row" style="flex-wrap:wrap"><button class="btn sm" data-a="resolve" data-id="' + r.id + '">' + t('resolve') + '</button>' +
        (tg.is_banned ? '<button class="btn sm ghost" data-a="ban" data-uid="' + esc(r.target_id) + '" data-v="0">' + t('unban') + '</button>' : '<button class="btn sm danger" data-a="ban" data-uid="' + esc(r.target_id) + '" data-v="1">' + t('ban') + '</button>') +
        (r.context === 'room' && r.message_id ? '<button class="btn sm ghost" data-a="admindel" data-id="' + r.message_id + '">' + t('del') + '</button>' : '') + '</div></div>';
    }).join('') : '<p class="muted">' + t('noReports') + '</p>') + '</div>';
  };

  function navItems() {
    var pend = S.requests.filter(function (r) { return S.me && r.to_id === S.me.id && r.status === 'pending' && !S.blocks[r.from_id]; }).length;
    var items = [['#rooms', 'rooms', t('navRooms'), 0], ['#chats', 'chats', t('navChats'), pend], ['#me', 'me', t('navMe'), 0]];
    if (S.me && S.me.is_admin) items.push(['#admin', 'admin', t('navAdmin'), 0]);
    var active = { room: 'rooms', dm: 'chats', edit: 'me' }[S.view] || S.view;
    return items.map(function (it) {
      var on = active === it[1];
      return '<button class="tab' + (on ? ' on' : '') + '" data-go="' + it[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + ic(it[1], 22) + '<span>' + esc(it[2]) + '</span>' + (it[3] ? '<span class="dot" data-badge="' + it[1] + '">' + it[3] + '</span>' : '') + '</button>';
    }).join('');
  }
  function updateBadges() {
    var side = $('.side nav'); if (side) side.innerHTML = navItems();
    var tb = $('.tabbar'); if (tb) tb.innerHTML = navItems();
  }

  function render() {
    var app = $('#app');
    var bare = ['config', 'loading', 'auth', 'recovery', 'setup', 'banned'].indexOf(S.view) >= 0;
    if (bare) { app.innerHTML = '<main class="main">' + V[S.view]() + '</main>'; return; }
    var chat = S.view === 'room' || S.view === 'dm';
    var keep = chat && $('#msgIn') ? $('#msgIn').value : '';
    app.innerHTML = '<aside class="side"><div class="logo">Chingu<span>.</span></div><nav aria-label="Main" class="stack" style="gap:4px">' + navItems() + '</nav></aside>' +
      '<main class="main">' + V[S.view]() + (chat ? '' : '<nav class="tabbar" aria-label="Main">' + navItems() + '</nav>') + '</main>';
    if (chat) { var inp = $('#msgIn'); if (inp && keep) inp.value = keep; var box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight; }
  }
  function renderMsgs(toBottom) {
    var el = $('#msgs'); if (!el) return;
    var near = toBottom || el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    if (S.view === 'room') el.innerHTML = msgsHTML(S.roomMsgs, 'room');
    else if (S.view === 'dm') {
      var rq = S.requests.filter(function (x) { return x.id === S.dmId; })[0];
      if (rq && !S.blocks[partnerOf(rq)]) el.innerHTML = msgsHTML(S.dmMsgs, 'dm');
    }
    if (near) el.scrollTop = el.scrollHeight;
  }

  // ---------- 시트 (팝업) ----------
  function openSheet(html, label) { $('#overlay').innerHTML = '<div class="sheet-bg"><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(label || '') + '">' + html + '</div></div>'; var f = $('#overlay .sheet button, #overlay .sheet textarea'); if (f) f.focus(); }
  function closeSheet() { $('#overlay').innerHTML = ''; }
  function findMsg(ctx, id) { var l = ctx === 'room' ? S.roomMsgs : S.dmMsgs; return l.filter(function (m) { return m.id === id; })[0]; }
  function msgUid(ctx, m) { return ctx === 'room' ? m.user_id : m.sender_id; }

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
    S.sheetUid = uid;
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
      (p.bio ? '<p class="small">' + esc(p.bio) + '</p>' : '') + act + '<button class="btn ghost block" data-a="close">' + t('close') + '</button>', p.nickname);
  }
  function reportSheet(uid, ctx, msg) {
    S.rep = { uid: uid, ctx: ctx, msgId: msg ? msg.id : null, text: msg ? msg.body : '', reason: null };
    var rs = t('reasons');
    openSheet('<h2>' + t('reportTitle') + '</h2><p class="small muted">' + t('reportWhy') + '</p><div class="stack" style="gap:8px">' +
      Object.keys(rs).map(function (k) { return '<button type="button" class="opt" data-a="reason" data-v="' + k + '" aria-pressed="false">' + esc(rs[k]) + '</button>'; }).join('') + '</div>' +
      '<form data-f="report" class="stack"><label class="field"><span>' + t('reportDetails') + '</span><textarea class="input" name="details" maxlength="500"></textarea></label><p class="err" id="repErr"></p><button class="btn block">' + t('reportSend') + '</button></form>' +
      '<button class="btn ghost block" data-a="close">' + t('cancel') + '</button>', t('reportTitle'));
  }

  // ---------- 클릭 ----------
  document.addEventListener('click', function (e) {
    if (e.target.classList && e.target.classList.contains('sheet-bg')) { closeSheet(); return; }
    var el = e.target.closest('[data-go],[data-a]'); if (!el || el.disabled) return;
    if (el.dataset.go) { e.preventDefault(); closeSheet(); go(el.dataset.go); return; }
    var a = el.dataset.a, d = el.dataset;
    if (a === 'lang') setLang(d.v);
    else if (a === 'authtab') { S.authTab = d.v; S.authErr = ''; S.authMsg = ''; render(); }
    else if (a === 'interest') {
      var i = S.fInterests.indexOf(d.v); if (i >= 0) S.fInterests.splice(i, 1); else S.fInterests.push(d.v);
      el.classList.toggle('on', i < 0); el.setAttribute('aria-pressed', String(i < 0));
    }
    else if (a === 'color') {
      S.fColor = d.v; Array.prototype.forEach.call(document.querySelectorAll('.swatch'), function (s) { s.classList.toggle('on', s === el); s.setAttribute('aria-pressed', String(s === el)); });
    }
    else if (a === 'close') closeSheet();
    else if (a === 'profile') { if (S.profiles[d.uid]) profileSheet(d.uid); }
    else if (a === 'msgmenu') {
      var ctx = d.ctx, m = findMsg(ctx, parseInt(d.id, 10)); if (!m) return;
      var uid = msgUid(ctx, m), mine = uid === S.me.id, h = '';
      if (!mine) h += '<button class="opt" data-a="correct" data-id="' + m.id + '" data-ctx="' + ctx + '">✎ ' + t('correct') + '</button>';
      h += '<button class="opt" data-a="profile" data-uid="' + esc(uid) + '">' + t('profile') + '</button>';
      if (!mine) h += '<button class="opt" data-a="report" data-uid="' + esc(uid) + '" data-ctx="' + ctx + '" data-id="' + m.id + '">' + t('report') + '</button>';
      if (ctx === 'room' && (mine || S.me.is_admin)) h += '<button class="opt" data-a="delmsg" data-id="' + m.id + '" style="color:var(--red)">' + t('del') + '</button>';
      openSheet('<div class="bubble ko">' + esc(m.body) + '</div><div class="stack" style="gap:8px">' + h + '</div><button class="btn ghost block" data-a="close">' + t('cancel') + '</button>', 'Message');
    }
    else if (a === 'correct') {
      var m2 = findMsg(d.ctx, parseInt(d.id, 10)); if (!m2) return; closeSheet();
      var p2 = S.profiles[msgUid(d.ctx, m2)] || {};
      S.correcting = { id: m2.id, name: p2.nickname || '' };
      var old = $('.compose'); if (old) old.outerHTML = composeHTML(d.ctx);
      var inp = $('#msgIn'); if (inp) { inp.value = m2.body; inp.focus(); }
    }
    else if (a === 'cancelcorr') { S.correcting = null; var o2 = $('.compose'); if (o2) o2.outerHTML = composeHTML(S.view); }
    else if (a === 'delmsg' || a === 'admindel') {
      var id = parseInt(d.id, 10);
      sb.from('room_messages').delete().eq('id', id).then(function (r) {
        if (r.error) return fail(r.error);
        closeSheet(); toast(t('deleted'));
        S.roomMsgs = S.roomMsgs.filter(function (x) { return x.id !== id; }); if (S.view === 'room') renderMsgs();
      });
    }
    else if (a === 'reqform') {
      openSheet('<h2>' + t('requestChat') + '</h2><form data-f="request" data-uid="' + esc(d.uid) + '" class="stack"><label class="field"><span>' + t('requestNote') + '</span><textarea class="input" name="note" maxlength="200"></textarea></label><button class="btn block">' + t('send') + '</button></form><button class="btn ghost block" data-a="close">' + t('cancel') + '</button>', t('requestChat'));
    }
    else if (a === 'block') {
      sb.from('blocks').insert({ blocked_id: d.uid }).then(function (r) {
        if (r.error && r.error.code !== '23505') return fail(r.error);
        S.blocks[d.uid] = true; closeSheet(); toast(t('blocked'));
        if (S.view === 'room' || S.view === 'dm') { if (S.view === 'dm') render(); else renderMsgs(); } else render();
      });
    }
    else if (a === 'unblock') {
      sb.from('blocks').delete().eq('blocked_id', d.uid).then(function (r) {
        if (r.error) return fail(r.error);
        delete S.blocks[d.uid]; closeSheet(); if (S.view === 'room') renderMsgs(); else render();
      });
    }
    else if (a === 'report') { var mm = d.id ? findMsg(d.ctx, parseInt(d.id, 10)) : null; reportSheet(d.uid, d.ctx, mm); }
    else if (a === 'reason') {
      S.rep.reason = d.v; Array.prototype.forEach.call(document.querySelectorAll('.opt[data-a="reason"]'), function (b) { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', String(b === el)); });
    }
    else if (a === 'accept' || a === 'decline') {
      var rid = parseInt(d.id, 10);
      sb.from('chat_requests').update({ status: a === 'accept' ? 'accepted' : 'declined' }).eq('id', rid).then(function (r) {
        if (r.error) return fail(r.error);
        loadRequests().then(function () { if (a === 'accept') go('#dm-' + rid); else render(); }).catch(fail);
      });
    }
    else if (a === 'editmsg') { closeSheet(); var mi = $('#msgIn'); if (mi) { mi.value = S.draft; mi.focus(); } }
    else if (a === 'logout') { sb.auth.signOut(); }
    else if (a === 'resolve') {
      sb.from('reports').update({ status: 'resolved' }).eq('id', parseInt(d.id, 10)).then(function (r) { if (r.error) return fail(r.error); loadReports(); });
    }
    else if (a === 'ban') {
      sb.rpc('admin_set_ban', { target: d.uid, banned: d.v === '1' }).then(function (r) {
        if (r.error) return fail(r.error);
        delete S.profiles[d.uid]; loadReports();
      });
    }
  });

  // ---------- 입력 양식 ----------
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, kind = f.dataset.f, fd = new FormData(f);
    var btn = f.querySelector('button:not([type="button"])');
    function busy(on) { if (btn) btn.disabled = on; }

    if (kind === 'auth') {
      var email = String(fd.get('email')).trim(), pw = String(fd.get('password'));
      S.authErr = ''; S.authMsg = ''; busy(true);
      var redirect = location.protocol.indexOf('http') === 0 ? location.origin + location.pathname : undefined;
      var p = f.dataset.mode === 'signup'
        ? sb.auth.signUp({ email: email, password: pw, options: redirect ? { emailRedirectTo: redirect } : {} })
        : sb.auth.signInWithPassword({ email: email, password: pw });
      p.then(function (r) {
        busy(false);
        if (r.error) { S.authErr = r.error.message; render(); return; }
        if (f.dataset.mode === 'signup' && !r.data.session) { S.authMsg = t('checkEmail'); S.authTab = 'login'; render(); }
      });
    }
    else if (kind === 'forgot') {
      busy(true);
      var rd = location.protocol.indexOf('http') === 0 ? location.origin + location.pathname : undefined;
      sb.auth.resetPasswordForEmail(String(fd.get('email')).trim(), rd ? { redirectTo: rd } : {}).then(function (r) {
        busy(false); S.authErr = r.error ? r.error.message : ''; S.authMsg = r.error ? '' : t('resetSent'); render();
      });
    }
    else if (kind === 'newpw') {
      busy(true);
      sb.auth.updateUser({ password: String(fd.get('password')) }).then(function (r) {
        busy(false); if (r.error) return fail(r.error);
        toast(t('passwordSaved')); S.recovery = false; S.loadedUid = null;
        try { history.replaceState(null, '', location.pathname + '#rooms'); } catch (x) {}
        afterLogin();
      });
    }
    else if (kind === 'setup' || kind === 'edit') {
      var row = {
        nickname: String(fd.get('nickname')).trim(), country: String(fd.get('country') || ''), level: String(fd.get('level')),
        native_lang: String(fd.get('native_lang')), learning_lang: String(fd.get('learning_lang')),
        interests: S.fInterests.slice(), bio: String(fd.get('bio') || '').trim(), avatar_color: S.fColor
      };
      var err = $('#formErr');
      if (GUARD.test(row.nickname + ' ' + row.bio)) { err.textContent = t('guardText'); return; }
      busy(true);
      var q;
      if (kind === 'setup') { row.id = S.session.user.id; row.birth_year = parseInt(fd.get('birth_year'), 10); q = sb.from('profiles').insert(row); }
      else q = sb.from('profiles').update(row).eq('id', S.me.id);
      q.then(function (r) {
        busy(false);
        if (r.error) { err.textContent = t('error') + ': ' + r.error.message; return; }
        if (kind === 'setup') { S.loadedUid = null; location.hash = '#rooms'; afterLogin(); }
        else {
          sb.from('profiles').select(PCOLS).eq('id', S.me.id).maybeSingle().then(function (r2) {
            if (r2.data) { S.me = r2.data; S.profiles[S.me.id] = r2.data; }
            toast(t('saved')); go('#me');
          });
        }
      });
    }
    else if (kind === 'send') {
      var inp = $('#msgIn'), text = inp.value.trim(); if (!text) return;
      if (GUARD.test(text)) {
        S.draft = text;
        openSheet(ic('shield', 28, '#B4380F') + '<h2>' + t('guardTitle') + '</h2><p class="small">' + t('guardText') + '</p><button class="btn block" data-a="editmsg">' + t('editMsg') + '</button>', t('guardTitle'));
        return;
      }
      var ctx = f.dataset.ctx, corr = S.correcting ? S.correcting.id : null;
      busy(true);
      var ins = ctx === 'room'
        ? sb.from('room_messages').insert({ room_id: S.roomId, body: text, correction_of: corr }).select(MCOLS).single()
        : sb.from('dm_messages').insert({ request_id: S.dmId, body: text, correction_of: corr }).select(DCOLS).single();
      ins.then(function (r) {
        busy(false);
        if (r.error) return fail(r.error);
        inp.value = ''; inp.focus();
        if (S.correcting) { S.correcting = null; var bar = $('.corrbar'); if (bar) bar.remove(); }
        var list = ctx === 'room' ? S.roomMsgs : S.dmMsgs;
        if (r.data && !list.some(function (x) { return x.id === r.data.id; })) { list.push(r.data); renderMsgs(true); }
      });
    }
    else if (kind === 'request') {
      var note = String(fd.get('note') || '').trim();
      if (GUARD.test(note)) { toast(t('guardText')); return; }
      busy(true);
      sb.from('chat_requests').insert({ to_id: f.dataset.uid, note: note }).then(function (r) {
        busy(false);
        if (r.error) return fail(r.error);
        closeSheet(); toast(t('requestSent')); loadRequests().catch(fail);
      });
    }
    else if (kind === 'report') {
      if (!S.rep || !S.rep.reason) { $('#repErr').textContent = t('reportWhy'); return; }
      busy(true);
      sb.from('reports').insert({ target_id: S.rep.uid, context: S.rep.ctx, message_id: S.rep.msgId, message_text: (S.rep.text || '').slice(0, 1000), reason: S.rep.reason, details: String(fd.get('details') || '').trim() }).then(function (r) {
        busy(false);
        if (r.error) return fail(r.error);
        closeSheet(); toast(t('reportThanks'));
      });
    }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('#overlay').innerHTML) closeSheet(); });

  init();
})();
