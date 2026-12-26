// Opens every screen in five display settings and checks layout, tap sizes, a way to get help, and accessibility.
// Usage: node screens.js [standard dark small large landscape] [screen names]. Pictures go to tests/shots.
const fs = require('fs');
const path = require('path');
const { launch, start } = require('./lib');
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });

const worry = ['tab:skills', 'skill:worry', 'startskill'];
const write = (id, text) => ({ id, text });
// name, starting point, then what to press or type
const SCREENS = [
  ['intro1', 'open', ['onext']], ['intro2', 'open', ['onext', 'onext']], ['intro3', 'open', ['onext', 'onext', 'onext']],
  ['welcome', 'welcome'], ['signin', 'welcome', ['signin']], ['passcode', 'welcome', ['signin', 'pass']], ['newphone', 'welcome', ['signin', 'newphone']],
  ['explore', 'explore'], ['code', 'welcome', ['go:code']], ['code-class', 'welcome', ['trycode:HMS-8B-2026']], ['code-used', 'welcome', ['trycode:HMS-2F8N-17']],
  ['scan', 'welcome', ['go:code', 'scan']], ['nocode', 'welcome', ['go:code', 'nocode']],
  ['confirm', 'welcome', ['go:code', 'fillcode', 'checkcode']], ['confirm-back', 'welcome', ['signin', 'newphone', 'recode', 'fillcode', 'checkcode']],
  ['privacy', 'privacy'],
  ['sky-pick', 'sky'], ['sky-words', 'sky', ['picksky:Stormy', 'cinext']], ['sky-morewords', 'sky', ['picksky:Stormy', 'cinext', 'morewords']],
  ['sky-topics', 'sky', ['picksky:Stormy', 'cinext', 'cinext']],
  ['sky-share', 'sky', ['picksky:Stormy', 'cinext', 'cinext', 'topic:Family', 'topic:Friends', 'share:Friends']],
  ['sky-done', 'sky', ['picksky:Stormy', 'cinext', 'cinext', 'cisave']],
  ['home', 'home'], ['home-set', 'sky', ['picksky:Clear', 'cinext', 'cinext', 'cisave', 'cidone']],
  ['home-care', 'questions', ['qskip', 'qskip', 'qskip', 'qskip', 'qskip', 'ans:2', 'qx', 'qlater']],
  ['home-reply', 'home', ['jump:reply']], ['home-alerted', 'alert', ['sumx']],
  ['home-worry', 'home', [...worry, write('w0', 'x'), 'wnext', 'can:no', 'wnext', 'when:Tomorrow', 'wnext', 'refdone', 'later:1']],
  ['home-slept', 'home', ['tab:skills', 'skill:wind', 'startskill', 'plend', 'sleepdone', 'later:1']],
  ['chat', 'home', ['jump:reply', 'go:chat']],
  ['skills', 'home', ['tab:skills']], ['skills-saved', 'home', ['tab:skills', 'need:saved']], ['skill', 'home', ['tab:skills', 'skill:wind']],
  ['play-breath', 'home', ['skill:breathe', 'startskill']], ['play-tap', 'home', ['skill:ground', 'startskill']],
  ['play-muscle', 'home', ['tab:skills', 'skill:muscle', 'startskill']], ['play-sleep', 'home', ['tab:skills', 'skill:wind', 'startskill']],
  ['sleep-end', 'home', ['tab:skills', 'skill:wind', 'startskill', 'plend']],
  ['worry', 'home', worry], ['thought', 'home', ['tab:skills', 'skill:thought', 'startskill']],
  ['reflect', 'home', ['skill:breathe', 'startskill', 'plend', 'after:h']],
  ['check-intro', 'home', ['qs']], ['check-question', 'questions', ['ans:1']],
  ['check-cope', 'questions', ['qskip', 'qskip', 'qskip', 'qskip', 'qskip', 'ans:3']],
  ['check-leave', 'questions', ['qskip', 'qskip', 'qskip', 'qskip', 'qskip', 'ans:3', 'qx']],
  ['check-review', 'questions', ['ans:3', 'qnext', 'qskip', 'qskip', 'qskip', 'qskip', 'qskip']],
  ['alert', 'alert'], ['alert-adult', 'alert', ['adult']], ['alert-mean', 'alert', ['mean:safeguarding']],
  ['alert-holiday', 'alert', ['term:holiday']], ['summary', 'alert', ['sum1']],
  ['month', 'month'], ['month-before', 'month', ['mon:-1']], ['journal', 'journal'], ['write', 'journal', ['write', 'to:adult']],
  ['entry', 'journal', ['entry:1']], ['entry-delete', 'journal', ['entry:1', 'jdel']],
  ['me', 'home', ['tab:me']], ['who', 'home', ['tab:me', 'go:who', 'lens:parent']], ['data', 'home', ['tab:me', 'go:data']],
  ['copy', 'home', ['tab:me', 'go:data', 'copy']], ['delete-all', 'home', ['tab:me', 'go:data', 'wipe']], ['close-account', 'home', ['tab:me', 'go:data', 'closeacc']],
  ['display', 'home', ['tab:me', 'go:display']], ['reminders', 'home', ['tab:me', 'rem', 'setrem:week', 'notif:yes']],
  ['reminders-refused', 'home', ['tab:me', 'rem', 'setrem:week', 'notif:no']], ['autolock', 'home', ['tab:me', 'autolock']], ['report', 'home', ['tab:me', 'report', 'setrep:0']],
  ['lock', 'lock'], ['switcher', 'switcher'],
  ['help', 'help'], ['help-message', 'help', ['helpv:msg']], ['help-childline', 'help', ['helpv:childline']], ['help-dial', 'help', ['dial:n111']],
];
const SETTINGS = {
  standard: {}, dark: { colorScheme: 'dark' }, small: { viewport: { width: 320, height: 568 } },
  large: { size: '2' }, landscape: { viewport: { width: 852, height: 393 } },
};
// questions that cover the page, and the picture shown in the app switcher
const NO_HELP = ['entry-delete', 'delete-all', 'alert-mean', 'help-dial', 'switcher', 'check-leave'];

const measure = () => {
  const app = document.querySelector('#app').getBoundingClientRect(), found = [];
  const layer = document.querySelector('#layerbox'), top = layer.firstChild ? layer : document.querySelector('#main');
  for (const e of top.querySelectorAll('button,input,textarea,h1,h2,h3,p,.row,.card')) {
    const box = e.getBoundingClientRect(), css = getComputedStyle(e);
    if (!box.width || e.closest('.skies') || e.matches('.vh') || css.visibility === 'hidden') continue;
    const id = (e.dataset.a || e.tagName) + ': ' + (e.innerText || '').slice(0, 30).replace(/\n/g, ' ');
    if (box.left < app.left - 2 || box.right > app.right + 2) found.push('off the side, ' + id);
    if (e.scrollWidth > e.clientWidth + 2 && css.overflow !== 'hidden' && !e.matches('textarea,input') && css.display !== 'inline') found.push('text too wide, ' + id);
    if (e.matches('button') && (box.width < 43.5 || box.height < 43.5) && !e.matches('.d,.ln')) found.push(`small target ${Math.round(box.width)}x${Math.round(box.height)}, ${id}`);
  }
  const help = [...document.querySelectorAll('#app [data-a=help],#app [data-a=qhelp]')].some(e => e.offsetParent && !e.closest('[inert]')) || /^Help/.test(layer.innerText) || !!layer.querySelector('[data-a^="helpv"]');
  return { found, help };
};

(async () => {
  const args = process.argv.slice(2), want = args.filter(a => SETTINGS[a]), only = args.filter(a => !SETTINGS[a]), browser = await launch();
  let checked = 0, problems = 0;
  const report = (...m) => { problems++; console.log(...m); };
  const run = async (setting, screens) => {
    const { size, ...options } = SETTINGS[setting], p = await start(browser, options);
    for (const [name, from, steps = []] of screens) {
      try {
        await p.jump(from);
        if (size) await p.a('size:' + size);
        for (const s of steps) typeof s === 'string' ? await p.a(s) : await p.fill('#' + s.id, s.text);
        await p.waitForTimeout(450);
        await p.screenshot({ path: path.join(OUT, `${setting}-${name}.png`) });
        const { found, help } = await p.evaluate(measure);
        for (const f of found) report(setting, name, f);
        if (!help && !NO_HELP.includes(name)) report(setting, name, 'no way to get help');
        if (setting === 'standard' || setting === 'dark') {
          await p.evaluate(axe);
          const bad = await p.evaluate(async () => (await axe.run('#app', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).slice(0, 3)}`));
          for (const b of bad) report(setting, name, b);
        }
        checked++;
      } catch (e) { report(setting, name, 'could not open:', e.message.split('\n')[0]); }
    }
    for (const e of new Set(p.errs)) report(setting, 'script error:', e);
    await p.context().close();
  };
  const jobs = Object.keys(SETTINGS).filter(s => !want.length || want.includes(s)).flatMap(s => [0, 1].map(h => [s, SCREENS.filter(([name], i) => i % 2 === h && (!only.length || only.includes(name)))]));
  // a few windows at a time keeps this to about a minute
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await run(...jobs.shift()); }));
  await browser.close();
  console.log(`${checked} screens checked, ${problems} problems`);
  process.exit(problems ? 1 : 0);
})();
