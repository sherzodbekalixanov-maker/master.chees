const T={uz:{play:'O‘yin',puz:'Taktika',les:'Darslar',prof:'Profil',start:'O‘yinni boshlash',res:'Taslim bo‘lish',win:'Siz yutdingiz',loss:'Siz yutqazdingiz',draw:'Durrang',you:'Siz',bot:'Bot',an:'Tahlil qilinmoqda…',good:'Jiddiy xato topilmadi.',best:'yaxshiroq edi',nick:'Nikingiz',level:'Darajangiz',save:'Saqlash',ok:'To‘g‘ri, mot!',no:'Bu mot emas. Yana urinib ko‘ring.',mate:'Oqlar yurib, 1 yurishda mot qiling',next:'Keyingi masala',rating:'Reyting',g:'O‘yinlar',lv:['Boshlovchi','O‘rtacha','Taktikasi kuchsiz','Turnir o‘yinchisi'],tip:['Donalar yurishini o‘rganing. Markazni egallang, shohni erta rokirovka qiling.','Har yurishdan oldin: qaysi donam himoyasiz?','Vilka, bog‘lash va shish zarbasini har kuni mashq qiling.','O‘yinlaringizni tahlil qiling, debyut rejalarini o‘rganing.']},
ru:{play:'Игра',puz:'Тактика',les:'Уроки',prof:'Профиль',start:'Начать партию',res:'Сдаться',win:'Вы выиграли',loss:'Вы проиграли',draw:'Ничья',you:'Вы',bot:'Бот',an:'Идёт анализ…',good:'Грубых ошибок не найдено.',best:'было лучше',nick:'Ваш ник',level:'Ваш уровень',save:'Сохранить',ok:'Верно, мат!',no:'Это не мат. Попробуйте ещё.',mate:'Белые начинают и ставят мат в 1 ход',next:'Следующая задача',rating:'Рейтинг',g:'Партии',lv:['Новичок','Средний','Слаб в тактике','Турнирный игрок'],tip:['Выучите ходы фигур. Занимайте центр, делайте раннюю рокировку.','Перед каждым ходом: какая моя фигура не защищена?','Каждый день тренируйте вилку, связку и сквозной удар.','Разбирайте свои партии и изучайте дебютные планы.']}};
const START=[100,300,500,900],DEPTH=[1,2,2,3];
let U;try{U=JSON.parse(localStorage.mc)}catch(e){}
U=U||{nick:'',level:null,rating:0,w:0,l:0,d:0,lang:'uz',hist:[]};
const save=()=>{try{localStorage.mc=JSON.stringify(U)}catch(e){}};
const $=id=>document.getElementById(id),t=k=>T[U.lang][k];
function el(tag,text,parent,click){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(click)e.onclick=click;parent&&parent.appendChild(e);return e}
let tab='play',G=new Chess(),sel=null,live=false,id=0,time=[0,0],mins=10,log=[],msg='',report=[],pz=0,pg;
const PZ=['6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1','r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1','7k/5Q2/6K1/8/8/8/8/8 w - - 0 1','6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1'];
const V={p:100,n:320,b:330,r:500,q:900,k:0};
function score(g){let s=0;g.board().forEach((row,r)=>row.forEach((p,c)=>{if(p){const center=p.type==='k'?0:14-2*(Math.abs(3.5-r)+Math.abs(3.5-c));s+=(p.color===g.turn()?1:-1)*(V[p.type]+center)}}));return s}
function search(g,d,a,b){const m=g.moves();if(!m.length)return g.in_check()?-1e5-d:0;if(g.in_draw())return 0;if(!d)return score(g);
m.sort((x,y)=>y.includes('x')-x.includes('x'));
for(const x of m){g.move(x);const v=-search(g,d-1,-b,-a);g.undo();if(v>a)a=v;if(a>=b)break}return a}
function rank(g,d){return g.moves().map(m=>{g.move(m);const v=-search(g,d,-1e6,1e6);g.undo();return{m,v}}).sort((a,b)=>b.v-a.v)}
function end(r){if(!live)return;live=false;const delta={win:20,loss:-15,draw:0}[r];U.rating=Math.max(0,U.rating+delta);U[{win:'w',loss:'l',draw:'d'}[r]]++;
U.hist.unshift({r,date:new Date().toLocaleDateString(),pgn:G.pgn()});U.hist=U.hist.slice(0,30);save();msg=t(r)+' ('+(delta>0?'+':'')+delta+')';report=[t('an')];render();
const game=id;setTimeout(()=>{if(game!==id)return;const out=[];log.forEach(x=>{const g=new Chess(x.fen),list=rank(g,1),mine=list.find(y=>y.m===x.san),loss=list[0].v-mine.v;if(loss>=150)out.push(x.n+'. '+x.san+' → '+list[0].m+' '+t('best'))});report=out.length?out:[t('good')];render()},50)}
function check(){if(G.in_checkmate())end(G.turn()==='w'?'loss':'win');else if(G.game_over())end('draw')}
function botMove(){const game=id;setTimeout(()=>{if(!live||game!==id)return;const list=rank(G,DEPTH[U.level]-1);const random=U.level===0&&Math.random()<.5;const pick=random?list[Math.random()*list.length|0]:list[0];G.move(pick.m);check();render()},250)}
function start(){id++;G=new Chess();sel=null;log=[];report=[];msg='';live=true;time=[mins*60,mins*60];render()}
setInterval(()=>{if(!live)return;const i=G.turn()==='w'?0:1;time[i]--;if(time[i]<=0){time[i]=0;end(i?'win':'loss')}else clocks()},1000);
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function clocks(){if($('c0')){$('c0').textContent=t('you')+' '+fmt(time[0]);$('c1').textContent=t('bot')+' '+fmt(time[1])}}
function board(parent,g,click){const b=el('div',null,parent);b.id='board';const targets=sel?g.moves({square:sel,verbose:true}).map(m=>m.to):[];
for(let r=8;r>0;r--)for(let f=0;f<8;f++){const sq='abcdefgh'[f]+r,p=g.get(sq),c=el('button',p?{p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'}[p.type]+'\uFE0E':'',b,()=>click(sq));
c.className=[(r+f)%2?'d':'',p?p.color+'p':'',sq===sel?'s':'',targets.includes(sq)?'t':''].join(' ');c.setAttribute('aria-label',sq+(p?' '+p.color+p.type:''))}}
function pick(g,sq){const p=g.get(sq);if(p&&p.color===g.turn()){sel=sq;render();return}if(!sel)return;const fen=g.fen(),m=g.move({from:sel,to:sq,promotion:'q'});sel=null;return m&&{fen,san:m.san}}
function playClick(sq){if(!live||G.turn()!=='w')return;const m=pick(G,sq);if(m){log.push({...m,n:log.length+1});check();render();if(live)botMove()}}
function puzClick(sq){if(msg===t('ok'))return;const m=pick(pg,sq);if(m){if(pg.in_checkmate())msg=t('ok');else{pg.undo();msg=t('no')}render()}}
function go(x){tab=x;sel=null;msg='';if(x==='puz')pg=new Chess(PZ[pz]);render()}
function render(){const main=$('main'),nav=$('nav');main.textContent=nav.textContent='';$('lang').value=U.lang;document.documentElement.lang=U.lang;
if(U.level===null)tab='prof';
['play','puz','les','prof'].forEach(k=>{const b=el('button',t(k),nav,()=>U.level!==null&&go(k));if(k===tab)b.className='on'});
$('me').textContent=U.level===null?'':U.nick+' · '+U.rating;
if(tab==='play'){const w=el('div',null,main);w.className='game';board(w,G,playClick);const a=el('aside',null,w);
if(live){el('div','',a).id='c1';el('div','',a).id='c0';$('c0').className=$('c1').className='clock';clocks();el('button',t('res'),a,()=>end('loss'))}
else{const s=el('select',null,a);[5,10,15,20].forEach(n=>el('option',n+' min',s).value=n);s.value=mins;s.onchange=()=>mins=+s.value;el('button',t('start'),a,start)}
el('h2',msg,a);report.forEach(x=>el('p',x,a))}
if(tab==='puz'){el('h2',t('mate'),main);board(main,pg,puzClick);el('p',msg,main);el('button',t('next'),main,()=>{pz=(pz+1)%PZ.length;go('puz')})}
if(tab==='les'){el('h2',t('lv')[U.level],main);el('p',t('tip')[U.level],main);const f=el('iframe',null,main);f.src='https://www.youtube.com/embed/gMarBH7bpyU';f.allowFullscreen=true;f.title='YouTube'}
if(tab==='prof'){el('h2',t('prof'),main);const n=el('input',null,main);n.placeholder=t('nick');n.value=U.nick;n.maxLength=20;el('p',t('level'),main);const s=el('select',null,main);t('lv').forEach((x,i)=>el('option',x+' ('+START[i]+')',s).value=i);s.value=U.level||0;s.disabled=U.level!==null;
el('button',t('save'),main,()=>{U.nick=n.value.trim()||'Player';if(U.level===null){U.level=+s.value;U.rating=START[U.level];tab='play'}save();render()});
if(U.level!==null){el('p',t('rating')+': '+U.rating+' | +'+U.w+' −'+U.l+' ='+U.d,main);el('h3',t('g'),main);U.hist.forEach(h=>{const d=el('details',null,main);el('summary',h.date+' — '+t(h.r),d);el('p',h.pgn,d)})}}}
$('lang').onchange=e=>{U.lang=e.target.value;msg='';save();if(!live)report=[];render()};
render();
