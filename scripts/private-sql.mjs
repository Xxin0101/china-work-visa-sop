import fs from 'node:fs';
const d=JSON.parse(fs.readFileSync('.private/import.json','utf8'));
const q=x=>"'"+String(x).replaceAll("'","''")+"'";
let sql='begin;\n';
sql+=`insert into public.visa_cases(id,title) values(${q(d.case_id)},${q(d.document.title)}) on conflict(id) do nothing;\n`;
sql+=`insert into public.visa_documents(case_id,html) values(${q(d.case_id)},${q(d.document.html)}) on conflict(case_id) do nothing;\n`;
for(const [name,rows] of [['visa_nodes',d.nodes],['visa_tasks',d.tasks],['visa_fields',d.fields.map(f=>({id:f.key,data:{value:f.value}}))]])for(const row of rows){
 const columns=['case_id','id',...(name==='visa_tasks'?['node_id']:[]),'data'];const vals=[d.case_id,row.id,...(name==='visa_tasks'?[row.node_id]:[]),JSON.stringify(row.data)];
 sql+=`insert into public.${name}(${columns.join(',')}) values(${vals.map(q).join(',')}) on conflict(case_id,id) do nothing;\n`;
}
fs.writeFileSync('.private/import.sql',sql+'commit;\n',{mode:0o600});console.log('Private import SQL prepared; never commit .private/.');
