export function decodeKey(k){
 if(k.startsWith('check-'))return {kind:'task',id:k.slice(6),field:'checked'};
 if(k.startsWith('task-text-'))return {kind:'task',id:k.slice(10),field:'text'};
 if(k.startsWith('date-'))return {kind:'case',id:k.slice(5),field:'value'};
 if(k.startsWith('note-'))return {kind:'node',id:k.slice(5),field:'note'};
 if(k.startsWith('field-')){const m=k.match(/^field-(owner|due|done|application|title|description)-(.+)$/);if(!m)throw Error('Unknown field');return {kind:'node',id:m[2],field:m[1]};}
 if(/^(new|renew|transfer|stay)-[\da-z]+$/.test(k))return {kind:'node',id:k,field:'status'};
 throw Error('Unknown key');
}
export class SaveQueue {
 constructor(save){this.save=save;this.pending=new Map();this.busy=false;this.counter=0;}
 get size(){return this.pending.size;}
 put(k,v){this.pending.set(k,{value:v,revision:++this.counter});}
 values(){return Object.fromEntries([...this.pending].map(([k,v])=>[k,v.value]));}
 async flush(){if(this.busy)return;this.busy=true;try{for(const [k,item] of [...this.pending]){await this.save(k,item.value);if(this.pending.get(k)?.revision===item.revision)this.pending.delete(k);}}finally{this.busy=false;}}
}
export function csvCell(value){return '"'+String(value??'').replace(/^[\s]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';}
