const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');
const URL = pathToFileURL(path.join(__dirname, '..', 'prototype.html')).href;

// Opens the prototype in its own browser window, with small helpers for driving it.
exports.start = async (browser, options = {}) => {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, ...options });
  const p = await context.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  // open one of the reviewer panel's starting points, such as home or questions
  p.jump = async hash => {
    await p.goto('about:blank');
    await p.goto(URL + '#' + hash);
    await p.waitForTimeout(400);
  };
  // press a control by its data-a action; controls in the app win over the reviewer panel
  p.a = async (key, wait = 120) => {
    await p.evaluate(k => {
      const all = root => [...document.querySelectorAll(`${root} [data-a="${k}"]`)];
      const e = all('#layerbox').pop() || all('#app')[0] || all('body')[0];
      if (!e) throw Error('no control ' + k);
      if (e.disabled) throw Error('disabled ' + k);
      e.click();
    }, key);
    await p.waitForTimeout(wait);
  };
  p.all = async (...keys) => { for (const k of keys) await p.a(k); };
  p.layer = () => p.evaluate(() => document.querySelector('#layerbox').innerText);
  p.main = () => p.evaluate(() => document.querySelector('#main').innerText);
  p.toast = () => p.evaluate(() => document.querySelector('#toast').innerText);
  p.has = key => p.evaluate(k => !!document.querySelector(`#app [data-a^="${k}"]`), key);
  return p;
};
exports.launch = () => chromium.launch();
