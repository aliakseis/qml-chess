.pragma library

// 0x88 chess core. Board squares: a8=0, h1=119.
var board=[], turn=1, castle=15, ep=-1, half=0, full=1, history=[], sanHistory=[], redoStack=[], selected=-1, legalNow=[], flipped=false, computer=false, gameOver=false;
var glyph={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
var knight=[-33,-31,-18,-14,14,18,31,33], bishop=[-17,-15,15,17], rook=[-16,-1,1,16], king=[-17,-16,-15,-1,1,15,16,17];
var startFen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
function on(s){return s>=0&&s<128&&!(s&0x88)} function name(s){return "abcdefgh"[s&7]+(8-(s>>4))} function idx(n){return (8-Number(n[1]))*16+"abcdefgh".indexOf(n[0])}
function color(p){return !p?0:p===p.toUpperCase()?1:-1} function clone(){return {b:board.slice(),t:turn,c:castle,e:ep,h:half,f:full}}
function setFen(f){var a=f.split(/\s+/),b=Array(128).fill("");a[0].split("/").forEach((row,r)=>{var c=0;for(var x of row){if(/[1-8]/.test(x))c+=Number(x);else b[r*16+c++]=x;}});board=b;turn=a[1]==="w"?1:-1;castle=0;for(var x of a[2]){if(x==="K")castle|=1;if(x==="Q")castle|=2;if(x==="k")castle|=4;if(x==="q")castle|=8;}ep=a[3]==="-"?-1:idx(a[3]);half=Number(a[4]||0);full=Number(a[5]||1);history=[];sanHistory=[];redoStack=[];selected=-1;gameOver=false;}
function fen(){var rows=[];for(var r=0;r<8;r++){var s="",n=0;for(var c=0;c<8;c++){var p=board[r*16+c];if(!p)n++;else{if(n)s+=n,n=0;s+=p;}}if(n)s+=n;rows.push(s);}var cs="";if(castle&1)cs+="K";if(castle&2)cs+="Q";if(castle&4)cs+="k";if(castle&8)cs+="q";return rows.join("/")+" "+(turn===1?"w":"b")+" "+(cs||"-")+" "+(ep<0?"-":name(ep))+" "+half+" "+full;}
function attacked(s,t,by){for(var f=0;f<128;f++){if(!on(f)||color(s.b[f])!==by)continue;var p=s.b[f].toLowerCase();if(p==="p"){if(t===f-16*by-1||t===f-16*by+1)return true;continue;}var ds=p==="n"?knight:p==="b"?bishop:p==="r"?rook:p==="q"?bishop.concat(rook):king;for(var d of ds){for(var x=f+d;on(x);x+=d){if(x===t)return true;if(s.b[x]||p==="n"||p==="k")break;}}}return false;}
function checked(s,c){var k=s.b.indexOf(c===1?"K":"k");return k<0||attacked(s,k,-c)}
function pseudo(s){var out=[];for(var f=0;f<128;f++){if(!on(f)||color(s.b[f])!==s.t)continue;var p=s.b[f].toLowerCase(),piece=s.b[f];function add(t,fl="",pr=""){if(s.b[t]&&s.b[t].toLowerCase()==="k")return;if(p==="p"&&(t>>4===0||t>>4===7)){for(var q of ["q","r","b","n"])out.push({f:f,t:t,fl:fl,pr:q});}else out.push({f:f,t:t,fl:fl,pr:pr});}
if(p==="p"){var t=f-16*s.t;if(on(t)&&!s.b[t]){add(t);var u=t-16*s.t;if((f>>4)===(s.t===1?6:1)&&!s.b[u])add(u);}for(var d of [-1,1]){var x=t+d;if(on(x)&&color(s.b[x])===-s.t)add(x);else if(x===s.e&&!s.b[x])add(x,"ep");}}
else{var ds=p==="n"?knight:p==="b"?bishop:p==="r"?rook:p==="q"?bishop.concat(rook):king;for(var d of ds)for(var t=f+d;on(t);t+=d){if(color(s.b[t])===s.t)break;add(t);if(s.b[t]||p==="n"||p==="k")break;}
if(p==="k"&&f===(s.t===1?116:4)&&!checked(s,s.t)){var rights=s.t===1?[1,2]:[4,8],rookPiece=s.t===1?"R":"r";if((s.c&rights[0])&&s.b[f+3]===rookPiece&&!s.b[f+1]&&!s.b[f+2]&&!attacked(s,f+1,-s.t)&&!attacked(s,f+2,-s.t))add(f+2,"castle");if((s.c&rights[1])&&s.b[f-4]===rookPiece&&!s.b[f-1]&&!s.b[f-2]&&!s.b[f-3]&&!attacked(s,f-1,-s.t)&&!attacked(s,f-2,-s.t))add(f-2,"castle");}}
}return out;}
function apply(s,m){var n={b:s.b.slice(),t:-s.t,c:s.c,e:-1,h:s.h,f:s.f},p=n.b[m.f],capt=n.b[m.t];n.b[m.f]="";n.b[m.t]=m.pr?(s.t===1?m.pr.toUpperCase():m.pr):p;if(m.fl==="ep")n.b[m.t+16*s.t]="";if(m.fl==="castle"){var rf=m.t>m.f?m.f+3:m.f-4,rt=m.t>m.f?m.f+1:m.f-1;n.b[rt]=n.b[rf];n.b[rf]="";}if(p==="K")n.c&=~3;if(p==="k")n.c&=~12;var bits={119:1,112:2,7:4,0:8};if(p.toLowerCase()==="r")n.c&=~(bits[m.f]||0);if(capt.toLowerCase()==="r")n.c&=~(bits[m.t]||0);n.e=p.toLowerCase()==="p"&&Math.abs(m.t-m.f)===32?(m.f+m.t)/2:-1;n.h=p.toLowerCase()==="p"||capt||m.fl==="ep"?0:s.h+1;n.f=s.f+(s.t===-1?1:0);return n;}
function legal(s){return pseudo(s).filter(m=>!checked(apply(s,m),s.t));}
function san(s,m){var p=s.b[m.f].toUpperCase(),cap=!!s.b[m.t]||m.fl==="ep",t=name(m.t),txt;if(m.fl==="castle")txt=m.t>m.f?"O-O":"O-O-O";else{txt=p==="P"?(cap?name(m.f)[0]:""):p; if(p!=="P"){var oth=legal(s).filter(x=>x.t===m.t&&x.f!==m.f&&s.b[x.f]===s.b[m.f]);if(oth.length)txt+=!oth.some(x=>(x.f&7)===(m.f&7))?name(m.f)[0]:!oth.some(x=>(x.f>>4)===(m.f>>4))?name(m.f)[1]:name(m.f);}txt+=(cap?"x":"")+t+(m.pr?"="+m.pr.toUpperCase():"");}var n=apply(s,m);return txt+(checked(n,n.t)?legal(n).length?"+":"#":"");}
function push(m){var s=clone(),notation=san(s,m),n=apply(s,m);history.push(s);sanHistory.push(notation);board=n.b;turn=n.t;castle=n.c;ep=n.e;half=n.h;full=n.f;redoStack=[];selected=-1;gameOver=!!result();}
function key(s){return s.b.join("")+":"+s.t+":"+s.c+":"+(s.e>=0?s.e:-1);}
function insufficient(s){var ps=[],bish=[];for(var i=0;i<128;i++)if(on(i)&&s.b[i]&&s.b[i].toLowerCase()!=="k"){ps.push(s.b[i].toLowerCase());if(s.b[i].toLowerCase()==="b")bish.push(((i>>4)+(i&7))%2);}if(!ps.length)return true;if(ps.length===1&&(ps[0]==="b"||ps[0]==="n"))return true;return ps.every(x=>x==="b")&&bish.every(x=>x===bish[0]);}
function repetitions(){var k=key(clone()),n=1;for(var s of history)if(key(s)===k)n++;return n;}
function drawClaim(){return !result()&&(half>=100||repetitions()>=3);}
function claimDraw(){gameOver=true;return drawClaim();}
function result(){var s=clone(),ms=legal(s);if(!ms.length)return checked(s,turn)?"Checkmate — "+(turn===1?"Black":"White")+" wins":"Draw — stalemate";if(insufficient(s))return "Draw — insufficient material";if(half>=150)return "Draw — 75-move rule";if(repetitions()>=5)return "Draw — fivefold repetition";return "";}

function move(f,t,pr){var m=legal(clone()).filter(x=>x.f===f&&x.t===t&&(pr?x.pr===pr:!x.pr));if(m.length===1){push(m[0]);return true;}return false;}
function undo(){if(!history.length)return;redoStack.push({state:clone(),san:sanHistory.pop()});var s=history.pop();board=s.b;turn=s.t;castle=s.c;ep=s.e;half=s.h;full=s.f;selected=-1;gameOver=false;}
function redo(){if(!redoStack.length)return;var item=redoStack.pop(),s=clone();history.push(s);sanHistory.push(item.san);board=item.state.b;turn=item.state.t;castle=item.state.c;ep=item.state.e;half=item.state.h;full=item.state.f;selected=-1;gameOver=false;}
function start(){setFen(startFen);} function moves(){return legal(clone());}
function moveText(){var out="";for(var i=0;i<sanHistory.length;i++){out+=(i%2===0?Math.floor(i/2)+1+". ":"")+sanHistory[i]+" ";}return out;}
function status(){var r=result();if(r)return r;var m=moves();if(repetitions()>=3)return (turn===1?"White":"Black")+" to move — draw claim (threefold repetition)";if(half>=100)return (turn===1?"White":"Black")+" to move — draw claim (50-move rule)";if(checked(clone(),turn))return (turn===1?"White":"Black")+" to move — CHECK";return turn===1?"White to move":"Black to move";}
function uciMove(uci){if(!uci||uci.length<4)return false;var f=idx(uci.substr(0,2)),t=idx(uci.substr(2,2)),pr=uci.length>4?uci[4]:"";return move(f,t,pr);}
function pgn(){var out="[Event \"Casual Game\"]\n[Site \"\"]\n[Date \"????.??.??\"]\n[Round \"-\"]\n[White \"Player\"]\n[Black \"Player\"]\n[Result \"*\"]\n\n";for(var i=0;i<sanHistory.length;i++)out+=(i%2===0?(Math.floor(i/2)+1)+". ":"")+sanHistory[i]+" ";return out+"*\n";}
function loadPgn(text){var tokens=text.replace(/\[[^\]]*\]/g," ").replace(/\([^)]*\)/g," ").replace(/\{[^}]*\}/g," ").replace(/\$\d+/g," ").split(/\s+/),movesFound=[];start();for(var tok of tokens){tok=tok.replace(/^\d+\.(?:\.\.)?/,"").replace(/[!?]+$/g,"");if(!tok||tok==="*"||tok==="1-0"||tok==="0-1"||tok==="1/2-1/2")continue;var cand=legal(clone()),chosen=null;for(var m of cand)if(san(clone(),m).replace(/[+#]$/,"" )===tok.replace(/[+#]$/,"")){chosen=m;break;}if(!chosen)return false;push(chosen);}return true;}


// Integrated lightweight engine (material + centralization, shallow alpha-beta).
var vals={p:100,n:300,b:320,r:500,q:900,k:0};
function engineEval(s){var z=0;for(var i=0;i<128;i++)if(on(i)&&s.b[i]){var p=s.b[i],c=color(p),t=p.toLowerCase(),f=i&7,r=7-(i>>4),center=3.5-Math.abs(f-3.5)+3.5-Math.abs(r-3.5);z+=c*(vals[t]+(t==='p'?(c===1?r:7-r)*5:0)+(t==='n'||t==='b'?center*8:t==='q'?center*2:0));}return z;}
function engineSearch(s,depth,alpha,beta){var ms=legal(s);if(!ms.length)return checked(s,s.t)?(s.t===-1?-99999:99999):0;if(depth===0)return engineEval(s);ms.sort(function(a,b){return (s.b[b.t]?vals[s.b[b.t].toLowerCase()]:0)-(s.b[a.t]?vals[s.b[a.t].toLowerCase()]:0);});if(s.t===1){var best=-1e9;for(var m of ms){best=Math.max(best,engineSearch(apply(s,m),depth-1,alpha,beta));alpha=Math.max(alpha,best);if(alpha>=beta)break;}return best;}else{var best=1e9;for(var m of ms){best=Math.min(best,engineSearch(apply(s,m),depth-1,alpha,beta));beta=Math.min(beta,best);if(alpha>=beta)break;}return best;}}
function bestEngineMove(depth){var s=clone(),ms=legal(s);if(!ms.length)return '';var best=null,score=s.t===1?-1e9:1e9;for(var m of ms){var n=apply(s,m),v=engineSearch(n,Math.max(1,depth-1),-1e9,1e9);if(s.t===1?v>score:v<score){score=v;best=m;}}return best?name(best.f)+name(best.t)+(best.pr||''):'';}

function initContext(c){ } function initCanvas(c){ }
