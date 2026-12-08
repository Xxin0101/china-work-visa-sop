import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {PGlite} from '@electric-sql/pglite';
test('PostgreSQL: RLS, authorized writes, atomic fields, and protected audit',async()=>{
 const db=new PGlite();const cid='00000000-0000-4000-8000-000000000001',editor='00000000-0000-4000-8000-000000000002',viewer='00000000-0000-4000-8000-000000000003',stranger='00000000-0000-4000-8000-000000000004';
 try{
 await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select jsonb_build_object('email','test@example.invalid')$$; grant usage on schema auth to authenticated;grant execute on all functions in schema auth to authenticated;create publication supabase_realtime;`);
 await db.exec(fs.readFileSync('supabase/schema.sql','utf8'));
 await db.query(`insert into auth.users values($1),($2),($3)`,[editor,viewer,stranger]);
 await db.query(`insert into public.visa_cases values($1,'Synthetic test case')`,[cid]);
 await db.query(`insert into public.visa_members values($1,$2,'editor'),($1,$3,'viewer')`,[cid,editor,viewer]);
 await db.query(`insert into public.visa_nodes(case_id,id,data) values($1,'new-1','{"owner":"","note":"","due":""}')`,[cid]);
 await db.query(`insert into public.visa_tasks(case_id,id,node_id,data) values($1,'new-1-0','new-1','{"checked":false,"text":"test"}')`,[cid]);
 await db.exec('set role anon');await assert.rejects(db.query('select * from public.visa_nodes'),/permission denied/);await db.exec('reset role');
 const login=async id=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');};
 const write=(kind,id,field,value)=>db.query('select public.visa_write_field($1,$2,$3,$4,$5::jsonb)',[cid,kind,id,field,JSON.stringify(value)]);
 await login(stranger);assert.equal((await db.query('select * from public.visa_nodes')).rows.length,0);await assert.rejects(write('node','new-1','note','attack'),/Not authorized/);
 await login(viewer);assert.equal((await db.query('select * from public.visa_nodes')).rows.length,1);await assert.rejects(write('node','new-1','note','attack'),/Not authorized/);
 await login(editor);await write('node','new-1','owner','Editor A');await write('node','new-1','note','Editor B');await write('task','new-1-0','checked',true);
 const node=(await db.query('select data from public.visa_nodes')).rows[0].data;assert.equal(node.owner,'Editor A');assert.equal(node.note,'Editor B');
 assert.equal((await db.query('select data from public.visa_tasks')).rows[0].data.checked,true);
 const audit=(await db.query("select * from public.visa_audit where actor_id=$1 and field='note'",[editor])).rows;assert.equal(audit.length,1);assert.equal(audit[0].old_value,'');assert.equal(audit[0].new_value,'Editor B');
 await assert.rejects(db.query("update public.visa_nodes set data='{}'"),/permission denied/);await assert.rejects(db.query('delete from public.visa_audit'),/permission denied/);await assert.rejects(db.query("insert into public.visa_members values($1,$2,'admin')",[cid,stranger]),/permission denied/);
 await assert.rejects(write('node','new-1','due','2026-02-31'));
 await assert.rejects(write('node','new-1','role','admin'),/Invalid field/);
 await assert.rejects(write('task','new-1-0','checked','true'),/Boolean required/);
 await db.exec('reset role');await db.query('delete from public.visa_members where user_id=$1',[editor]);await login(editor);assert.equal((await db.query('select * from public.visa_nodes')).rows.length,0);await assert.rejects(write('node','new-1','owner','again'),/Not authorized/);
 }finally{await db.close();}
});
