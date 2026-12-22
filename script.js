'use strict';
const $=id=>document.getElementById(id);
const KEY='smartsave_web_users_v1';
const DAILY_CAP=50000;
const incomeCats=['Gaji','Uang saku','Bonus','Hadiah','Usaha','Investasi','Lainnya'];
const expenseCats=['Makanan','Transportasi','Belanja','Hiburan','Pendidikan','Kesehatan','Tagihan','Kebutuhan rumah','Lainnya'];
const wishCats=['Gadget','Pendidikan','Liburan','Kendaraan','Fashion','Hobi','Rumah','Lainnya'];
let activeUser=null,dialogHandler=null,toastTimer=null;
function users(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}}
function saveUsers(data){localStorage.setItem(KEY,JSON.stringify(data))}
function keyFor(s){return String(s||'').toLocaleLowerCase('id-ID')}
function money(n){return new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n)||0)}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function addDays(date,days){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function dayDiff(a,b){return Math.max(0,Math.ceil((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/86400000))}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
function freshUser(n,u,p){return {nama:n,username:u,password:p,transactions:[],wishlists:[],budgetDays:30,budgetStart:null,lastBudgetDate:null,freeSavings:0,todayBudget:0,todaySpent:0}}
function showLogin(){activeUser=null;$('appView').classList.add('hidden');$('loginView').classList.remove('hidden');$('loginPassword').value=''}
function showApp(user){activeUser=user;normalizeUser();rolloverDay();$('loginView').classList.add('hidden');$('appView').classList.remove('hidden');$('greeting').textContent=`Halo, ${user.nama}! Yuk kelola keuanganmu hari ini.`;render()}
$('loginForm').addEventListener('submit',e=>{e.preventDefault();let u=$('loginUsername').value.trim(),p=$('loginPassword').value,all=users(),found=Object.keys(all).find(k=>keyFor(k)===keyFor(u));if(!found||all[found].password!==p){toast('Username atau password tidak sesuai.');return}showApp(all[found])});
$('showRegister').addEventListener('click',()=>openForm('Buat akun SmartSave',[{name:'nama',label:'Nama lengkap',type:'text'},{name:'username',label:'Username',type:'text'},{name:'password',label:'Password',type:'password'}],v=>{let all=users();if(!v.nama.trim()||!v.username.trim()||!v.password){toast('Semua kolom wajib diisi.');return false}if(Object.keys(all).some(k=>keyFor(k)===keyFor(v.username))){toast('Username sudah digunakan.');return false}all[v.username]=freshUser(v.nama.trim(),v.username.trim(),v.password);saveUsers(all);$('loginUsername').value=v.username;toast('Akun berhasil dibuat! Silakan masuk.')}));
function normalizeUser(){activeUser.transactions ||= [];activeUser.wishlists ||= [];activeUser.budgetDays ||= 30;activeUser.freeSavings ||= 0;activeUser.todayBudget ||= 0;activeUser.todaySpent ||= 0}
function persist(){let all=users();all[activeUser.username]=activeUser;saveUsers(all);render()}
function sum(type){return activeUser.transactions.filter(t=>t.type===type).reduce((a,t)=>a+(Number(t.amount)||0),0)}
function balance(){return sum('Pemasukan')-sum('Pengeluaran')-sum('Setoran')}
function wishlistSavings(){return activeUser.wishlists.reduce((a,w)=>a+(Number(w.saved)||0),0)}
function remainingDays(){if(!activeUser.budgetStart)return activeUser.budgetDays||30;let end=addDays(activeUser.budgetStart,activeUser.budgetDays-1);return Math.max(1,dayDiff(today(),end)+1)}
function spendingPool(){return Math.max(0,balance()-Number(activeUser.freeSavings||0)-wishlistSavings())}
function rolloverDay(){
  const t=today();
  if(!activeUser.lastBudgetDate){activeUser.lastBudgetDate=t;activeUser.todaySpent=activeUser.transactions.filter(x=>x.type==='Pengeluaran'&&x.date===t).reduce((a,x)=>a+x.amount,0);recalculateDailyBudget();return}
  if(activeUser.lastBudgetDate!==t){
    const unused=Math.max(0,Number(activeUser.todayBudget||0)-Number(activeUser.todaySpent||0));
    activeUser.freeSavings=(Number(activeUser.freeSavings)||0)+unused;
    activeUser.todaySpent=0;activeUser.lastBudgetDate=t;recalculateDailyBudget();saveUsers(usersWithActive());
  }else{
    activeUser.todaySpent=activeUser.transactions.filter(x=>x.type==='Pengeluaran'&&x.date===t).reduce((a,x)=>a+x.amount,0);
    if(!activeUser.todayBudget)recalculateDailyBudget();
  }
}
function usersWithActive(){let all=users();all[activeUser.username]=activeUser;return all}
function recalculateDailyBudget(){
  if(!activeUser.budgetStart){activeUser.todayBudget=0;return}
  const days=remainingDays();
  activeUser.todayBudget=Math.min(DAILY_CAP,Math.floor(spendingPool()/days));
}
function render(){
 if(!activeUser)return;
 const inc=sum('Pemasukan'),exp=sum('Pengeluaran'),bal=balance();
 $('balanceValue').textContent=money(bal);$('incomeValue').textContent=money(inc);$('expenseValue').textContent=money(exp);
 const limit=Number(activeUser.todayBudget)||0,spent=Number(activeUser.todaySpent)||0,remaining=Math.max(0,limit-spent);
 $('dailyLimit').textContent=money(limit);$('todaySpent').textContent=money(spent);$('todayRemaining').textContent=money(remaining);$('freeSavingsValue').textContent=money(activeUser.freeSavings||0);
 $('budgetProgress').style.width=(limit?Math.min(100,spent/limit*100):0)+'%';
 $('periodInfo').textContent=activeUser.budgetStart?`${remainingDays()} hari tersisa dalam periode anggaran • Batas maksimal Rp50.000/hari`:'Atur lama penggunaan uang saat menambahkan pemasukan pertama.';
 const msg=$('budgetMessage');msg.className='budget-message';
 if(!activeUser.budgetStart)msg.textContent='Tambahkan pemasukan untuk mulai mengatur anggaran harian.';
 else if(spent>limit){msg.textContent=`Pengeluaran melewati batas sebesar ${money(spent-limit)}. Kurangi pengeluaran dan periksa sisa saldo.`;msg.classList.add('warning')}
 else if(limit>0&&spent>=limit){msg.textContent='Batas harian sudah tercapai. Sebaiknya hentikan pengeluaran hari ini.';msg.classList.add('warning')}
 else if(limit>0&&spent>=limit*0.8){msg.textContent=`Perhatian, kamu sudah menggunakan ${Math.round(spent/limit*100)}% dari batas harian. Sisa ${money(remaining)}.`;msg.classList.add('warning')}
 else if(limit===0&&bal>0){msg.textContent='Anggaran harian belum tersedia. Periksa periode penggunaan uang atau saldo yang tersisa.';msg.classList.add('warning')}
 else msg.textContent=`Kamu masih memiliki ${money(remaining)} untuk digunakan hari ini. Batas maksimal adalah Rp50.000. Sisa batas yang tidak terpakai otomatis masuk ke tabungan bebas pada hari berikutnya.`;
 renderTransactions();renderWishlists();
}
function categoryIcon(c,income=false){let s=(c||'').toLowerCase();if(/makan|food/.test(s))return'food.png';if(/transport|kendaraan|mobil|motor|car/.test(s))return'car.png';if(/belanja|fashion/.test(s))return'shopping.png';if(/hiburan|hobi|game/.test(s))return'game.png';if(/pendidikan/.test(s))return'graduation.png';if(/kesehatan|sayur|greens/.test(s))return'greens.png';if(/tagihan|rumah/.test(s))return'wallet.png';if(/gadget/.test(s))return'smartphone.png';if(/liburan/.test(s))return'calendar.png';if(/tabungan|setor/.test(s))return'piggy.png';if(income||/gaji|bonus|usaha|investasi|hadiah|saku/.test(s))return'money.png';return'purse.png'}
function categoryColor(c,income=false){let s=(c||'').toLowerCase();if(income||/gaji|bonus|usaha|investasi|hadiah|saku/.test(s))return'#e1f1dc';if(/makan|food|kuliner/.test(s))return'#ffebd3';if(/hiburan|hobi|game|fashion|belanja/.test(s))return'#fae0eb';if(/transport|kendaraan|mobil|motor|car/.test(s))return'#dcedf7';if(/sayur|greens|kesehatan/.test(s))return'#e1f1dc';if(/tabungan|setor/.test(s))return'#ffe8be';if(/gadget/.test(s))return'#d5e1ff';if(/pendidikan/.test(s))return'#e2daff';if(/liburan/.test(s))return'#ccefe5';if(/rumah|tagihan/.test(s))return'#ffe5be';return'#eee7f2'}
function wishlistIcon(w){let n=w.name.toLowerCase(),c=w.category.toLowerCase();if(/hp|handphone|smartphone|ponsel|iphone|android/.test(n))return'smartphone.png';if(/tas|tote|backpack|ransel/.test(n))return'bag.png';if(/laptop|notebook|komputer|pc/.test(n))return'laptop.png';if(/sepatu|sneaker|sandal/.test(n))return'shoes.png';if(/buku|novel|komik/.test(n))return'book.png';if(/rumah|kontrakan|kos/.test(n))return'house.png';if(/mobil|motor|sepeda/.test(n))return'vehicle.png';if(/headphone|headset|earphone/.test(n))return'headphones.png';if(/koper|liburan|travel/.test(n))return'suitcase.png';if(c.includes('gadget'))return'smartphone.png';if(c.includes('fashion'))return'bag.png';if(c.includes('pendidikan'))return'book.png';if(c.includes('kendaraan'))return'vehicle.png';if(c.includes('liburan'))return'suitcase.png';if(c.includes('hobi'))return'headphones.png';if(c.includes('rumah'))return'house.png';return categoryIcon(w.category,false)}
function renderTransactions(){let box=$('transactionList');box.replaceChildren();let arr=activeUser.transactions;if(!arr.length){box.innerHTML='<div class="empty-state">Belum ada transaksi. Tambahkan pemasukan atau pengeluaran pertamamu.</div>';return}arr.slice().reverse().forEach(t=>{let row=document.createElement('div');row.className='transaction-row';row.style.background=categoryColor(t.category,t.type==='Pemasukan');let img=document.createElement('img');img.src='assets/'+categoryIcon(t.category,t.type==='Pemasukan');img.alt='';let copy=document.createElement('div');copy.className='row-copy';let title=document.createElement('strong');title.textContent=t.note;let sub=document.createElement('small');sub.textContent=`${t.category} • ${t.date}`;copy.append(title,sub);let amount=document.createElement('span');amount.className='amount '+(t.type==='Pemasukan'?'positive':'negative');amount.textContent=(t.type==='Pemasukan'?'+ ':'− ')+money(t.amount);row.append(img,copy,amount);box.append(row)})}
function renderWishlists(){let box=$('wishlistList');box.replaceChildren();if(!activeUser.wishlists.length){box.innerHTML='<div class="empty-state">Belum ada wishlist. Tambahkan tujuan tabunganmu.</div>';return}activeUser.wishlists.forEach((w,i)=>{let pct=Math.min(100,Math.round(w.saved/w.target*100));let row=document.createElement('div');row.className='wishlist-row';row.style.background=categoryColor(w.category);let img=document.createElement('img');img.src='assets/'+wishlistIcon(w);img.alt='';let main=document.createElement('div');main.className='wishlist-main';let name=document.createElement('strong');name.textContent=w.name;let amounts=document.createElement('p');amounts.textContent=`${money(w.saved)} / ${money(w.target)}`;let track=document.createElement('div');track.className='progress-track';let fill=document.createElement('div');fill.className='progress-fill';fill.style.width=pct+'%';track.append(fill);let label=document.createElement('div');label.className='progress-label';label.textContent=pct+'% tercapai';main.append(name,amounts,track,label);let actions=document.createElement('div');actions.className='row-actions';let edit=document.createElement('button');edit.className='soft-button blue';edit.textContent='✎ Edit';edit.onclick=()=>editWishlist(i);let del=document.createElement('button');del.className='soft-button pink';del.textContent='× Hapus';del.onclick=()=>deleteWishlist(i);actions.append(edit,del);row.append(img,main,actions);box.append(row)})}
function openForm(title,fields,onSave){$('dialogTitle').textContent=title;let host=$('dialogFields');host.replaceChildren();fields.forEach(f=>{let label=document.createElement('label');label.className='field-label';label.textContent=f.label;let input;if(f.type==='select'){input=document.createElement('select');input.className='field-select';f.options.forEach(o=>{let op=document.createElement('option');op.value=o;op.textContent=o;input.append(op)});if(f.value)input.value=f.value}else{input=document.createElement('input');input.className='field-input';input.type=f.type||'text';input.value=f.value??'';if(f.type==='number'){input.min='1';input.step='1'}}input.id='field_'+f.name;input.required=f.required!==false;label.htmlFor=input.id;host.append(label,input)});dialogHandler=()=>{let vals={};fields.forEach(f=>vals[f.name]=$('field_'+f.name).value);let ok=onSave(vals);if(ok!==false)$('formDialog').close()};$('formDialog').showModal()}
$('dialogForm').addEventListener('submit',e=>{e.preventDefault();if(dialogHandler)dialogHandler()});$('cancelDialog').onclick=()=>$('formDialog').close();
function addTransaction(type){
 let cats=type==='Pemasukan'?incomeCats:expenseCats;
 const fields=[{name:'note',label:`Keterangan ${type.toLowerCase()}`,type:'text'},{name:'amount',label:'Nominal (Rp)',type:'number'},{name:'category',label:'Kategori:',type:'select',options:cats}];
 if(type==='Pemasukan'&&!activeUser.budgetStart)fields.push({name:'days',label:'Uang ini akan digunakan berapa hari? (contoh: 30)',type:'number',value:30});
 openForm(type,fields,v=>{
  let amount=Number(v.amount);if(!v.note.trim()||!Number.isFinite(amount)||amount<=0){toast('Nominal tidak valid.');return false}
  if(type==='Pengeluaran'&&amount>balance()){toast('Saldo tidak mencukupi.');return false}
  if(type==='Pemasukan'&&!activeUser.budgetStart){let days=Number(v.days);if(!Number.isInteger(days)||days<1||days>365){toast('Masukkan periode antara 1 sampai 365 hari.');return false}activeUser.budgetDays=days;activeUser.budgetStart=today();activeUser.lastBudgetDate=today()}
  activeUser.transactions.push({type,note:v.note.trim(),amount,category:v.category,date:today()});
  if(type==='Pengeluaran'){activeUser.todaySpent=(Number(activeUser.todaySpent)||0)+amount;if(activeUser.todaySpent>activeUser.todayBudget)toast(`Peringatan: batas harian terlewati ${money(activeUser.todaySpent-activeUser.todayBudget)}.`);else if(activeUser.todaySpent>=activeUser.todayBudget)toast('Batas pengeluaran harian sudah tercapai.')}
  if(type==='Pemasukan')recalculateDailyBudget();
  persist();return true;
 });
}
function addWishlist(){openForm('Tambah Wishlist',[{name:'name',label:'Nama barang impian:',type:'text'},{name:'category',label:'Kategori:',type:'select',options:wishCats},{name:'target',label:'Target tabungan (Rp):',type:'number'}],v=>{let target=Number(v.target);if(!v.name.trim()||!target||target<=0){toast('Nama dan target harus diisi dengan benar.');return false}activeUser.wishlists.push({name:v.name.trim(),category:v.category,target,saved:0});persist();return true})}
function editWishlist(i){let w=activeUser.wishlists[i];openForm('Edit Wishlist',[{name:'name',label:'Nama wishlist:',type:'text',value:w.name},{name:'category',label:'Kategori:',type:'select',options:wishCats,value:w.category},{name:'target',label:'Target tabungan (Rp):',type:'number',value:w.target}],v=>{let target=Number(v.target);if(!v.name.trim()||!target||target<=0||target<w.saved){toast('Periksa nama dan target. Target tidak boleh di bawah tabungan terkumpul.');return false}w.name=v.name.trim();w.category=v.category;w.target=target;persist();return true})}
function deleteWishlist(i){let w=activeUser.wishlists[i];if(confirm(`Hapus wishlist ${w.name}? Tabungan yang sudah dialokasikan akan dikembalikan ke tabungan bebas.`)){activeUser.freeSavings=(Number(activeUser.freeSavings)||0)+Number(w.saved||0);activeUser.transactions=activeUser.transactions.filter(t=>!(t.type==='Setoran'&&t.note==='Setoran untuk '+w.name));activeUser.wishlists.splice(i,1);persist();toast('Wishlist dihapus dan tabungannya dikembalikan.')}}
function addSaving(){
 const opts=['Tabungan bebas / dana darurat',...activeUser.wishlists.map(w=>w.name)];
 openForm('Alokasikan tabungan',[{name:'destination',label:'Simpan ke:',type:'select',options:opts},{name:'amount',label:`Nominal (maksimal ${money(activeUser.freeSavings||0)} tabungan bebas)`,type:'number'}],v=>{
  let amount=Number(v.amount),available=Number(activeUser.freeSavings)||0;
  if(!Number.isFinite(amount)||amount<=0||amount>available){toast('Nominal melebihi tabungan bebas yang tersedia.');return false}
  if(v.destination==='Tabungan bebas / dana darurat'){toast('Uang tetap tersimpan sebagai dana cadangan.');return true}
  let w=activeUser.wishlists.find(x=>x.name===v.destination);if(!w){toast('Wishlist tidak ditemukan.');return false}
  if(amount>w.target-w.saved){toast('Nominal melebihi sisa target wishlist.');return false}
  activeUser.freeSavings-=amount;w.saved+=amount;persist();return true;
 });
}
$('addIncome').onclick=()=>addTransaction('Pemasukan');$('addExpense').onclick=()=>addTransaction('Pengeluaran');$('addWishlist').onclick=addWishlist;$('addSaving').onclick=addSaving;$('logoutButton').onclick=()=>{if(confirm('Keluar dari akun SmartSave?'))showLogin()};
