// The scene is drawn in the same 900 × 600 space as the village.
function landscape(place) {
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const use=(id,x,y,s=1)=>'<use href="#'+id+'" transform="translate('+x+' '+y+') scale('+s+')"/>';
  const sky=`<defs>
    <linearGradient id="air" x2="0" y2="1"><stop stop-color="#63cfee"/><stop offset="1" stop-color="#ffefb6"/></linearGradient>
    <linearGradient id="bay" x2=".15" y2="1"><stop stop-color="#187dbd"/><stop offset=".5" stop-color="#1acbd1"/><stop offset="1" stop-color="#9cebc9"/></linearGradient>
    <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffeaa8"/><stop offset="1" stop-color="#ffc76f"/></linearGradient>
    <g id="puff"><path fill="white" opacity=".84" d="M0 0a21 21 0 0 1 25-18 32 32 0 0 1 60-4Q119-29 122 0Z"/></g>
    <g id="fan"><path fill="#fffbdf" stroke="#76382a" stroke-width="4" d="M-4 0l-4-87h24L5 0Z"/><path d="M-5-82h18v18H-5Z" fill="#ff7c50"/></g>
    <g id="mill"><path d="M-44 0l21-116h46L44 0Z" fill="#fff2c8" stroke="#a66946" stroke-width="5"/><path d="M-41-104L0-142l41 38Z" fill="#cc493d"/><path d="M-13 0v-29a13 13 0 0 1 26 0V0" fill="#8a4e31"/>
    <g transform="translate(0 -91)"><g class="blades">${repeat(4,i=>'<use href="#fan" transform="rotate('+i*90+')"/>')}</g><circle r="10" fill="#854733"/></g></g>
    <g id="patch"><rect x="-115" y="-52" width="230" height="108" rx="24" fill="#6c9e40"/>
    <rect x="-115" y="-60" width="230" height="105" rx="22" fill="#975536" stroke="#efb96f" stroke-width="7"/>
    ${repeat(4,i=>'<rect x="-102" y="'+(-51+i*24)+'" width="204" height="17" rx="9" fill="#c2784e"/>')}</g>
    <g id="bell"><path d="M-29 0v-115h58V0" fill="#ef584b"/><path d="M-44-110L0-155l44 45Z" fill="#7a3b39"/><circle cy="-84" r="18" fill="#ffec85"/><path d="M-34-53h68" stroke="white" stroke-width="21"/></g>
    <g id="palmTree"><path d="M0 0Q-25-73 9-135" fill="none" stroke="#995839" stroke-width="19"/><path d="M0 0Q-25-73 9-135" stroke="#e49756" stroke-width="14" stroke-dasharray="16 5" fill="none"/>
    <path fill="#15764e" d="M9-135q-89-35-96 46 29-38 96-46 80-30 88 45-31-36-88-45-52-4-44 69 17-44 44-69 52-1 48 63-21-50-48-63"/>
    <path fill="#56b944" d="M9-135q-35-68-95-23 57-5 95 23 34-75 90-31-56 4-90 31"/><circle cx="4" cy="-126" r="13" fill="#aa6534"/></g>
  </defs>
  <rect width="900" height="200" fill="url(#air)"/>
  <circle cx="696" cy="61" r="40" fill="#fff5bc"/>
  <g class="breeze">${use('puff',32,55,.9)+use('puff',300,66,.62)+use('puff',747,69,.72)}</g>
  <path fill="#64b29d" d="M0 143Q127 25 263 106Q410 4 540 100Q742 29 900 99V203H0Z"/>`;
  if(place==='coast')return sky+`
    <path fill="url(#bay)" d="M0 106h900v494H0Z"/>
    ${repeat(32,i=>'<path d="M'+((i*131)%889)+' '+(126+i*11)+'h'+(12+i%4*10)+'" stroke="#e4ffff" stroke-width="4" stroke-linecap="round" opacity=".6"/>')}
    <path d="M-20 251 Q200 145 279 300 T617 291 Q735 192 928 230V620H-20Z" stroke="#92fff6" stroke-width="45" fill="url(#gold)"/>
    <path d="M-20 251 Q200 145 279 300 T617 291 Q735 192 928 230V620H-20Z" stroke="#fff8dc" stroke-width="12" fill="url(#gold)"/>
    <path d="M454 430V139" stroke="#7b4130" stroke-width="119"/><path d="M454 430V139" stroke="#eaa558" stroke-width="111" stroke-dasharray="19 4"/>
    ${use('bell',105,204,.95)+use('palmTree',825,320,1.2)+use('palmTree',60,580,1.12)+use('palmTree',868,614,.86)}
    ${repeat(20,i=>'<ellipse cx="'+(i*139%880)+'" cy="'+(434+i*67%153)+'" rx="8" ry="4" fill="#dea95f" opacity=".65"/>')}`;
  const ranch=place==='ranch';
  return sky+`<path d="M0 138Q182 76 430 137Q717 88 900 135V600H0Z" fill="url(#lawn)"/>
    <path d="M-5 357Q216 310 484 344T916 337M450 120V622" stroke="#ffe199" stroke-width="62" fill="none"/>
    ${repeat(13,i=>use(i%2?'berry':'oak',i*81,141+i%3*9,.48+i%3*.11))}
    ${use('cabin',ranch?450:175,159,ranch?.84:.64)+use('mill',ranch?156:745,150,.79)}
    ${repeat(8,i=>use('meadow',i*120+17,560-i%3*12,.85))}
    ${repeat(6,i=>{
      const x=153+i%3*297,y=245+Math.floor(i/3)*216;
      return ranch?'<ellipse cx="'+x+'" cy="'+y+'" rx="122" ry="64" fill="#86c757" stroke="#d8ee85" stroke-width="5"/>'+use('fence',x-106,y-60,1.14):use('patch',x,y);
    })}
    ${repeat(9,i=>use('sprig',i*118,630-(i%3)*9,.85))}`;
}
