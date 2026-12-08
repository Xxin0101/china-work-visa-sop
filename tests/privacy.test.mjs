import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {parseHTML} from 'linkedom';
const file=new URL('../src/template.html',import.meta.url);
test('public page contains no original case records or legacy API',()=>{
 assert.ok(fs.existsSync(file),'public login template has not been generated');
 const html=fs.readFileSync(file,'utf8');
 for(const text of [String.fromCodePoint(40644,37995,25104),'const seed=','localStorage','/api/state'])assert.equal(html.includes(text),false,'private or legacy content found');
 assert.ok(html.includes('login-form'));
});
test('protected imported document retains 45 nodes and 181 tasks', {skip:!fs.existsSync('.private/import.json')},()=>{
 const data=JSON.parse(fs.readFileSync('.private/import.json','utf8'));const {document}=parseHTML(data.document.html);
 assert.equal(document.querySelectorAll('.state').length,45);assert.equal(document.querySelectorAll('.checktask').length,181);
 assert.equal(data.nodes.length,45);assert.equal(data.tasks.length,181);
 for(const id of ['new','renew','transfer','stay','planner','export','refs'])assert.ok(document.getElementById(id),id);
 assert.ok(document.querySelector('.toc .subnav'));assert.equal(document.querySelectorAll('script').length,0);
});
