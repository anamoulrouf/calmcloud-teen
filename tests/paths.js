// Walks the paths a pupil can take and checks what the app promises on each one.
// Usage: node paths.js [part of a test name]
const assert = require('assert/strict');
const { launch, start } = require('./lib');
const has = (text, pattern) => assert.match(text, pattern);
const not = (text, pattern) => assert.doesNotMatch(text, pattern);
const skip = n => Array(n).fill('qskip');
const setSky = ['picksky:Foggy', 'cinext', 'cinext'];

const TESTS = {
  'a class, used, expired or unknown code never shows a name': async p => {
    for (const [code, says] of [['HMS-8B-2026', /whole class/], ['HMS-2F8N-17', /has been used/], ['HMS-5C3D-88', /run out/], ['NOPE', /.+/]]) {
      await p.jump('welcome'); await p.a('go:code'); await p.fill('#code', code); await p.a('checkcode');
      has(await p.main(), says); not(await p.main(), /Alex|Maya/);
    }
  },
  'your own code opens your account, once': async p => {
    await p.jump('welcome'); await p.all('go:code', 'fillcode', 'checkcode'); has(await p.main(), /Alex/); has(await p.main(), /came with you/);
    await p.all('isme', 'agree'); await p.a('cix'); await p.all('tab:me', 'signout', 'signoutyes', 'go:code');
    await p.fill('#code', 'HMS-4K7Q-29'); await p.a('checkcode'); has(await p.main(), /has been used/);
  },
  'the primary school card is only for pupils who were in it': async p => {
    await p.jump('welcome'); await p.a('go:code'); await p.fill('#code', 'HMS-9T2W-63'); await p.a('checkcode');
    has(await p.main(), /Maya/); not(await p.main(), /primary/);
  },
  'themes are private until you turn one on, and some never can be': async p => {
    await p.jump('sky'); await p.all(...setSky, 'topic:Family', 'topic:Friends');
    has(await p.main(), /No themes shared/); assert.equal(await p.has('share:Family'), false);
    await p.a('share:Friends'); has(await p.main(), /Friends came up/); not(await p.main(), /Family came up/);
    await p.all('cisave', 'cidone', 'tab:me', 'go:who', 'lens:parent'); has(await p.main(), /Friends came up/); not(await p.main(), /Family came up/i);
  },
  'taking a topic away stops sharing it': async p => {
    await p.jump('sky'); await p.all(...setSky, 'topic:Friends', 'share:Friends', 'topic:Friends', 'cisave', 'cidone', 'tab:me', 'go:who', 'lens:parent');
    not(await p.main(), /Friends came up/);
  },
  'check-in themes: hard answers stay private unless shared, coping never can be': async p => {
    await p.jump('questions');
    for (let i = 0; i < 6; i++) await p.all('ans:' + [3, 0, 0, 0, 0, 2][i], 'qnext');
    has(await p.main(), /No themes shared/); assert.equal(await p.has('qshare:Coping'), false);
    await p.a('qfinish'); has(await p.main(), /No themes shared/);
  },
  'coping answers offer help before anything is sent': async p => {
    await p.jump('questions'); await p.all(...skip(5), 'ans:2'); has(await p.main(), /Nobody has been told/);
    await p.a('ans:3'); has(await p.main(), /When you finish, Mr Bennett/); assert.ok(await p.has('help'));
    await p.a('qx'); has(await p.layer(), /Talk to someone/); await p.a('qbin'); has(await p.main(), /Things sounded like a lot/);
    await p.a('carex'); not(await p.main(), /Things sounded like a lot/);
  },
  'skipping the coping question still points to help': async p => {
    await p.jump('questions'); for (const x of [3, 3, 0, 3, 0]) await p.all('ans:' + x, 'qnext');
    await p.a('qskip'); has(await p.main(), /skipped the question about coping/);
  },
  'the alert page can be found again, says home may be contacted, and lets you choose who': async p => {
    await p.jump('alert'); has(await p.main(), /Home may be contacted/); has(await p.main(), /next school day/);
    await p.all('adult', 'setadult:shah', 'close'); has(await p.main(), /Ms Shah will speak to you/);
    await p.all('sumx', 'go:alerted'); has(await p.main(), /Thank you for telling us/);
    await p.a('term:holiday'); has(await p.main(), /School is closed right now/); has(await p.main(), /4 January/); not(await p.main(), /next school day/);
  },
  'get help never costs you your writing': async p => {
    await p.jump('home'); await p.all('tab:skills', 'skill:worry', 'startskill'); await p.fill('#w0', 'my worry');
    await p.all('help', 'helpbreathe', 'plend', 'refdone'); assert.equal(await p.inputValue('#w0'), 'my worry');
    await p.jump('journal'); await p.a('write'); await p.fill('#jt', 'half a thought');
    await p.all('help', 'close'); assert.equal(await p.inputValue('#jt'), 'half a thought');
    await p.all('help', 'helpbreathe', 'plx'); assert.equal(await p.inputValue('#jt'), 'half a thought');
  },
  'messages can be read back and answered': async p => {
    await p.jump('help'); await p.a('helpv:msg'); await p.fill('#msg', 'hello miss'); await p.all('send', 'close', 'go:chat');
    has(await p.main(), /hello miss/); await p.a('reply'); has(await p.main(), /thanks for telling me/);
    await p.fill('#cm', 'second one'); await p.a('csend'); has(await p.main(), /second one/);
    await p.a('jump:reply'); has(await p.main(), /Ms Shah replied/); await p.a('go:chat'); await p.a('back'); not(await p.main(), /Ms Shah replied/);
  },
  'a finished check-in can be opened, is not asked again for two weeks, and can be deleted': async p => {
    await p.jump('questions'); await p.all('ans:3', 'qnext', ...skip(5), 'qfinish', 'sumx');
    has(await p.main(), /Next check-in from/); assert.equal(await p.has('qs'), false);
    await p.a('lastsum'); has(await p.main(), /Here’s what you told us/); await p.all('delsum', 'delsumyes');
    await p.all('tab:home'); await p.jump('questions'); await p.all('ans:3', 'qnext', ...skip(5), 'qfinish', 'sumx', 'later:14'); assert.ok(await p.has('qs'));
  },
  'a saved check-in reopens where you left it': async p => {
    await p.jump('questions'); await p.all('ans:1', 'qnext', 'qx', 'qlater'); has(await p.main(), /question 2 of 6/); await p.a('resume');
    await p.all(...skip(5), 'qx', 'qlater'); has(await p.main(), /Check your answers/); await p.a('resume'); assert.ok(await p.has('qfinish'));
  },
  'a parked worry comes back when you said': async p => {
    await p.jump('home'); await p.all('tab:skills', 'skill:worry', 'startskill'); await p.fill('#w0', 'the test');
    await p.all('wnext', 'can:no', 'wnext', 'when:Tomorrow', 'wnext', 'refdone'); not(await p.main(), /You parked a worry/);
    await p.a('later:1'); has(await p.main(), /You parked a worry/);
    await p.evaluate(() => document.querySelector('[data-a^="wlook"]').click()); await p.waitForTimeout(200); has(await p.inputValue('#jt'), /the test/);
    await p.a('jclose'); not(await p.main(), /You parked a worry/);
  },
  'the sleep skill ends in the dark, and asks the next day': async p => {
    await p.jump('home'); await p.all('tab:skills', 'skill:wind', 'startskill', 'plend'); has(await p.main(), /Sleep well/); assert.equal(await p.has('after'), false);
    await p.a('sleepdone'); not(await p.main(), /How was sleep/); await p.a('later:1'); has(await p.main(), /How was sleep/);
    await p.a('slept:l'); not(await p.main(), /How was sleep/);
  },
  'sessions end on a full breath': async p => {
    for (const [skill, breath] of [['breathe', 12], ['wind', 11]]) {
      await p.jump('home'); await p.all('tab:skills', 'skill:' + skill, 'startskill');
      const [, min, sec] = (await p.main()).match(/(\d+):(\d\d) left/);
      assert.equal((min * 60 + +sec) % breath, 0, skill);
    }
  },
  'signing out and in brings back your own skies': async p => {
    await p.jump('welcome'); await p.all('go:code', 'fillcode', 'checkcode', 'isme', 'agree', ...setSky, 'cisave', 'cidone', 'tab:me', 'signout', 'signoutyes', 'signin', 'unlock', 'tab:me', 'go:data');
    has(await p.main(), /You have 1 sky,/);
  },
  'a new phone brings back your own skies': async p => {
    await p.jump('sky'); await p.all(...setSky, 'cisave', 'cidone', 'tab:me', 'go:data'); const before = (await p.main()).match(/You have .*/)[0];
    await p.all('back', 'signout', 'signoutyes', 'signin', 'newphone', 'recode', 'fillcode', 'checkcode'); has(await p.main(), /skies come back/);
    await p.all('isme', 'tab:me', 'go:data'); assert.equal((await p.main()).match(/You have .*/)[0], before);
  },
  'when Face ID fails, the passcode works': async p => {
    await p.jump('lock'); await p.all('face', 'unlock'); has(await p.layer(), /didn’t recognise/); await p.a('pass');
    await p.fill('#pc', '123456'); await p.a('passok'); assert.ok(await p.has('tab:me'));
  },
  'deleting removes everything it lists': async p => {
    await p.jump('questions'); await p.all('ans:3', 'qx', 'qlater', 'tab:me', 'go:data', 'wipe'); has(await p.layer(), /unfinished/);
    await p.a('wipeyes'); has(await p.main(), /0 skies, 0 journal entries, 0 check-ins and 0 finished skills/);
    await p.all('back', 'tab:home'); not(await p.main(), /Your check-in is saved/);
  },
  'closing the account really ends it': async p => {
    await p.jump('home'); await p.all('tab:me', 'go:data', 'closeacc', 'closeask', 'closeyes'); assert.ok(await p.has('go:code'));
  },
  'you see your copy before it is saved': async p => {
    await p.jump('journal'); await p.all('tab:me', 'go:data', 'copy'); has(await p.layer(), /Skies[\s\S]*Journal[\s\S]*check-ins/); await p.a('export'); has(await p.toast(), /saves to Files/);
  },
  'saying no to notifications blocks nothing': async p => {
    await p.jump('home'); await p.all('tab:me', 'rem', 'setrem:week', 'notif:no'); has(await p.layer(), /Notifications are off/);
    await p.all('notifagain', 'setrem:school', 'notif:yes'); await p.fill('#remat', '17:30'); await p.a('close'); has(await p.main(), /School days, 17:30/);
  },
  'each month has its own patterns, and the calendar stops where you joined': async p => {
    await p.jump('month'); const seen = new Set();
    for (let i = 0; i < 24; i++) {
      seen.add((await p.main()).split('What you might notice')[1] || (await p.main()));
      if (await p.evaluate(() => getComputedStyle(document.querySelector('[data-a="mon:-1"]')).visibility === 'hidden')) break;
      await p.a('mon:-1');
    }
    assert.ok(seen.size >= 2 && seen.size < 6, `${seen.size} months`);
  },
  'Childline can be reached by chat and in sign language': async p => {
    await p.jump('help'); await p.a('helpv:childline'); has(await p.layer(), /online chat/); has(await p.layer(), /BSL/);
  },
  'looking around without an account saves nothing': async p => {
    await p.jump('explore'); await p.all('go:who', 'lens:school'); has(await p.main(), /None right now/);
  },
};

(async () => {
  const browser = await launch(), jobs = Object.entries(TESTS).filter(([n]) => n.includes(process.argv[2] || ''));
  const total = jobs.length; let failed = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (jobs.length) {
      const [name, test] = jobs.shift(), p = await start(browser);
      try { await test(p); assert.deepEqual(p.errs, []); console.log('pass ', name); }
      catch (e) { failed++; console.log('FAIL ', name, '\n     ', e.message.split('\n').slice(0, 6).join(' ').slice(0, 500)); }
      await p.context().close();
    }
  }));
  await browser.close();
  console.log(`${total - failed} of ${total} paths passed`);
  process.exit(failed ? 1 : 0);
})();
