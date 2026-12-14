const $=id=>document.getElementById(id);
function el(tag,text,parent,click){const e=document.createElement(tag);e.textContent=text;if(click)e.onclick=click;parent.appendChild(e);return e}
let db,me,gid=null,game,chess=new Chess(),sel=null,peer=null,busy=false;
async function q(p){const{data,error}=await p;$('err').textContent=error?error.message:'';return data}
if(!SB_URL||!SB_KEY){$('err').textContent='config.js faylida Supabase URL va kalitni kiriting.';$('auth').hidden=true}else{db=supabase.createClient(SB_URL,SB_KEY);start()}
async function start(){const s=await q(db.auth.getSession());me=s&&s.session&&s.session.user.id;$('auth').hidden=!!me;$('app').hidden=!me;if(me)refresh()}
const creds=()=>({email:$('email').value.trim(),password:$('pass').value});
$('in').onclick=async()=>{const d=await q(db.auth.signInWithPassword(creds()));if(d.session)start()};
$('up').onclick=async()=>{const d=await q(db.auth.signUp({...creds(),options:{data:{nick:$('nick').value.trim(),level:$('level').value}}}));if(d.session)start();else if(d.user)$('err').textContent='Emailingizni tasdiqlang.'};
$('out').onclick=async()=>{await db.auth.signOut();location.reload()};
$('add').onclick=async()=>{const p=await q(db.from('profiles').select('id').eq('nick',$('find').value.trim()).maybeSingle());if(!p){$('err').textContent='Topilmadi / Не найдено';return}await q(db.from('friends').insert({b:p.id}));refresh()};
$('send').onclick=async()=>{const body=$('text').value.trim();if(!body||!peer)return;$('text').value='';await q(db.from('messages').insert({to_id:peer.id,body}));refresh()};
$('resign').onclick=async()=>{if(game&&!game.result){await q(db.rpc('finish',{g:gid,kind:'loss'}));refresh()}};
async function refresh(){if(busy)return;busy=true;try{
const top=await q(db.from('profiles').select('*').order('rating',{ascending:false}).limit(20))||[];
const fr=await q(db.from('friends').select('*'))||[];
const games=await q(db.from('games').select('*').order('id',{ascending:false}).limit(10))||[];
const ids=[me,...fr.flatMap(f=>[f.a,f.b]),...games.flatMap(g=>[g.white,g.black])];
const people=await q(db.from('profiles').select('*').in('id',ids))||[];
const P=Object.fromEntries(people.map(p=>[p.id,p]));
$('me').textContent=P[me]?P[me].nick+' · '+P[me].rating:'';
$('top').textContent='';top.forEach(p=>el('li',p.nick+' — '+p.rating,$('top')));
$('friends').textContent='';fr.forEach(f=>{const id=f.a===me?f.b:f.a,row=el('p',(P[id]?P[id].nick:'?')+' ',$('friends'));
if(f.ok){el('button','Chat',row,()=>{peer=P[id];refresh()});el('button','♟ O‘ynash / Играть',row,async()=>{const g=await q(db.from('games').insert({black:id}).select().single());if(g){gid=g.id;refresh()}})}
else if(f.b===me)el('button','Qabul / Принять',row,async()=>{await q(db.from('friends').update({ok:true}).match({a:f.a,b:me}));refresh()});else el('span','⏳',row)});
$('games').textContent='';games.forEach(g=>el('button',P[g.white]?.nick+' – '+P[g.black]?.nick+' '+(g.result||'…'),$('games'),()=>{gid=g.id;sel=null;refresh()}));
game=games.find(g=>g.id===gid);await show();
$('chat').hidden=!peer;if(peer){$('with').textContent=peer.nick;const m=await q(db.from('messages').select('*').or(`and(from_id.eq.${me},to_id.eq.${peer.id}),and(from_id.eq.${peer.id},to_id.eq.${me})`).order('id',{ascending:false}).limit(30))||[];$('msgs').textContent='';m.reverse().forEach(x=>el('p',(x.from_id===me?'→ ':'← ')+x.body,$('msgs')))}
}finally{busy=false}}
async function show(){chess=new Chess();if(game)game.moves.forEach(m=>chess.move(m));draw();
if(!game){$('status').textContent='';return}
const mine=game.white===me?'w':'b';
$('status').textContent=game.result?'Natija / Итог: '+({w:'1-0',b:'0-1',d:'½-½'})[game.result]:chess.turn()===mine?'Sizning navbatingiz / Ваш ход':'Raqib navbati / Ход соперника';
if(!game.result&&chess.game_over()){if(!chess.in_checkmate())await q(db.rpc('finish',{g:gid,kind:'draw'}));else if(chess.turn()===mine)await q(db.rpc('finish',{g:gid,kind:'loss'}))}}
function draw(){const b=$('board');b.textContent='';const flip=game&&game.black===me,to=sel?chess.moves({square:sel,verbose:true}).map(m=>m.to):[];
for(let i=0;i<64;i++){const k=flip?63-i:i,f=k%8,r=8-(k>>3),sq='abcdefgh'[f]+r,p=chess.get(sq),c=el('button',p?{p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'}[p.type]+'\uFE0E':'',b,()=>tap(sq));
c.className=[(r+f)%2?'d':'',p?p.color+'p':'',sq===sel?'s':'',to.includes(sq)?'t':''].join(' ')}}
async function tap(sq){if(!game||game.result||chess.turn()!==(game.white===me?'w':'b'))return;const p=chess.get(sq);if(p&&p.color===chess.turn()){sel=sq;draw();return}if(!sel)return;const m=chess.move({from:sel,to:sq,promotion:'q'});sel=null;if(!m){draw();return}draw();await q(db.rpc('play',{g:gid,san:m.san,ply:game.moves.length}));refresh()}
setInterval(()=>{if(me)refresh()},3000);
