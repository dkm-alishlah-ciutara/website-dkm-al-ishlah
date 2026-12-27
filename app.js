(() => {
  'use strict';
  const cfg = window.DKM_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (n) => 'Rp' + new Intl.NumberFormat('id-ID').format(Number(n || 0));
  const today = () => new Date().toLocaleDateString('en-CA');
  const fmtDate = (d) => d ? new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric'}).format(new Date(d+'T00:00:00')) : 'Tanggal menyusul';
  const toast = (message) => { const el=$('toast'); el.textContent=message; el.classList.add('show'); window.setTimeout(()=>el.classList.remove('show'),3500); };
  const setMessage = (id, message) => { if ($(id)) $(id).textContent = message; };
  const setBusy = (button, busy, label) => { if (!button) return; if (busy) { button.dataset.originalText ||= button.textContent; button.disabled=true; button.textContent=label||'Memproses…'; } else { button.disabled=false; if(button.dataset.originalText){button.textContent=button.dataset.originalText;delete button.dataset.originalText;} } };
  const ensureHidden = (form, id) => { let el=$(id); if(!el){el=document.createElement('input');el.type='hidden';el.id=id;form.prepend(el);} return el; };
  $('year').textContent = new Date().getFullYear();
  $('financeDate').value = today();
  if (cfg.ADMIN_EMAIL_HINT && $('loginEmail')) $('loginEmail').value = cfg.ADMIN_EMAIL_HINT;
  $('menuToggle').addEventListener('click', ()=>$('mainNav').classList.toggle('open'));
  document.querySelectorAll('#mainNav a').forEach(a=>a.addEventListener('click',()=>$('mainNav').classList.remove('open')));
  $('openLogin').addEventListener('click',()=>{$('loginModal').classList.add('show');$('loginModal').setAttribute('aria-hidden','false');$('loginEmail').focus();});
  $('closeLogin').addEventListener('click',()=>{$('loginModal').classList.remove('show');$('loginModal').setAttribute('aria-hidden','true');});
  $('loginModal').addEventListener('click',e=>{if(e.target===$('loginModal')){$('loginModal').classList.remove('show');$('loginModal').setAttribute('aria-hidden','true');}});

  let db=null, user=null, events=[], transactions=[], budgets=[], photos=[], settings=null;
  if (!window.supabase || !cfg.SUPABASE_URL || !cfg.SUPABASE_PUBLISHABLE_KEY) {
    setMessage('publicUpdated','Konfigurasi Supabase belum lengkap');
    setMessage('adminStatus','Konfigurasi Supabase belum siap. Periksa config.js.');
    return;
  }
  db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});

  const fetchRows = async (table, order='created_at', ascending=false, limit=500) => {
    const {data,error}=await db.from(table).select('*').order(order,{ascending}).limit(limit);
    if(error) throw error; return data||[];
  };
  const publicUrl = (path) => db.storage.from('dkm-gallery').getPublicUrl(path).data.publicUrl;
  const safeError = (err) => err?.message || 'Terjadi kesalahan. Periksa koneksi dan konfigurasi Supabase.';

  function renderSettings() {
    if(!settings) return;
    const title=settings.donation_title || 'Bersama memakmurkan dan membangun masjid.';
    const desc=settings.donation_description || 'Dukungan dan sedekah masyarakat sangat berarti untuk menunjang pembangunan, perawatan, dan kegiatan Masjid Jami Al-Ishlah.';
    const heading=document.querySelector('#donasi h2'); if(heading) heading.textContent=title;
    const paragraph=document.querySelector('#donasi p'); if(paragraph) paragraph.textContent=desc;
    const detail=[settings.donation_account,settings.donation_recipient].filter(Boolean).join(' · ');
    let detailEl=$('publicDonationDetail');
    if(!detailEl){detailEl=document.createElement('p');detailEl.id='publicDonationDetail';$('donateWa').insertAdjacentElement('afterend',detailEl);}
    detailEl.textContent=detail;
    if($('donationTitle')) $('donationTitle').value=settings.donation_title||'';
    if($('donationDescription')) $('donationDescription').value=settings.donation_description||'';
    if($('donationAccount')) $('donationAccount').value=settings.donation_account||'';
    if($('donationRecipient')) $('donationRecipient').value=settings.donation_recipient||'';
  }
  function renderPublic() {
    const publishedEvents=events.filter(e=>e.published).sort((a,b)=>(a.event_date||'9999').localeCompare(b.event_date||'9999'));
    $('agendaList').innerHTML=publishedEvents.length?publishedEvents.map(e=>`<article class="agenda-item"><div><h3>${esc(e.title)}</h3><p>${esc(e.category)} · ${esc(e.location||'Masjid Jami Al-Ishlah')}${e.event_time?' · '+esc(String(e.event_time).slice(0,5)):''}</p><p>${esc(e.description||'')}</p></div><span class="date-pill">${fmtDate(e.event_date)}</span></article>`).join(''):'<p class="empty">Belum ada agenda yang dipublikasikan.</p>';
    const cards=publishedEvents.filter(e=>e.description).slice(0,6);
    $('activityGrid').innerHTML=cards.length?cards.map(e=>`<article class="activity"><div class="activity-icon">☪</div><h3>${esc(e.title)}</h3><p>${esc(e.description)}</p></article>`).join(''):'<article class="activity"><div class="activity-icon">☪</div><h3>Kegiatan DKM</h3><p>Informasi kegiatan akan diperbarui oleh pengurus masjid.</p></article>';
    const pubTx=transactions.filter(t=>t.published);
    const cash=pubTx.filter(t=>t.book_type==='kas');
    const inc=cash.filter(t=>t.transaction_type==='income').reduce((s,t)=>s+Number(t.amount),0);
    const out=cash.filter(t=>t.transaction_type==='expense').reduce((s,t)=>s+Number(t.amount),0);
    $('publicCash').textContent=cash.length?money(inc-out):'Belum tersedia';
    $('publicEventsCount').textContent=publishedEvents.length+' kegiatan';
    const latest=pubTx.map(t=>t.transaction_date).sort().reverse()[0];
    $('publicUpdated').textContent=latest?fmtDate(latest):'—';
    const grouped={};
    pubTx.filter(t=>t.book_type==='event').forEach(t=>{const ev=events.find(x=>x.id===t.event_id);if(!ev||!ev.published)return;grouped[ev.id] ||= {title:ev.title,income:0,expense:0};grouped[ev.id][t.transaction_type==='income'?'income':'expense']+=Number(t.amount);});
    const groups=Object.values(grouped);
    $('publicFinanceList').innerHTML=groups.length?groups.map(v=>`<article class="report-item"><div><h3>${esc(v.title)}</h3><p>Pemasukan ${money(v.income)} · Pengeluaran ${money(v.expense)}</p></div><b>${money(v.income-v.expense)}</b></article>`).join(''):'<p class="empty">Belum ada laporan kegiatan yang dipublikasikan.</p>';
    const visiblePhotos=photos.filter(p=>p.published);
    $('galleryGrid').innerHTML=visiblePhotos.length?visiblePhotos.map(p=>`<img class="gallery-photo" src="${esc(publicUrl(p.storage_path))}" alt="${esc(p.title)}" loading="lazy">`).join(''):'<div class="gallery-placeholder"><span>▧</span><p>Dokumentasi kegiatan akan ditambahkan oleh admin.</p></div>';
    renderSettings();
  }
  async function loadPublic() {
    try {
      const [ev,tx,gal,settingResult]=await Promise.all([
        fetchRows('dkm_events','event_date',true,300),fetchRows('dkm_finance_transactions','transaction_date',false,1000),
        fetchRows('dkm_gallery','created_at',false,100),db.from('dkm_site_settings').select('*').eq('id',true).maybeSingle()
      ]);
      if(settingResult.error) throw settingResult.error;
      events=ev;transactions=tx;photos=gal;settings=settingResult.data;renderPublic();
    } catch(err) { console.warn('Konten publik belum dapat dimuat:',err); setMessage('publicUpdated','Data belum tersedia · '+safeError(err)); }
  }
  async function verifyAdmin(candidate) {
    const {data,error}=await db.from('dkm_admins').select('user_id,email').eq('user_id',candidate.id).maybeSingle();
    if(error) throw error;
    if(!data) throw new Error('Akun ini belum diberi izin sebagai admin DKM. Hubungi pemilik proyek Supabase.');
    return data;
  }
  function showAdmin() { $('adminPanel').classList.add('show');$('adminPanel').setAttribute('aria-hidden','false'); }
  function hideAdmin() { $('adminPanel').classList.remove('show');$('adminPanel').setAttribute('aria-hidden','true'); }
  $('loginForm').addEventListener('submit',async e=>{
    e.preventDefault();const button=e.submitter||$('loginForm').querySelector('button[type="submit"]');setBusy(button,true,'Memeriksa akun…');setMessage('loginMessage','Memeriksa akun…');
    try {
      const {data,error}=await db.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});
      if(error) throw error; await verifyAdmin(data.user); user=data.user;
      $('loginModal').classList.remove('show');$('loginModal').setAttribute('aria-hidden','true');showAdmin();await loadAdmin();setMessage('loginMessage','');toast('Login admin berhasil.');
    } catch(err) { await db.auth.signOut();user=null;hideAdmin();setMessage('loginMessage',safeError(err)); }
    finally {setBusy(button,false);}
  });
  $('adminLogout').addEventListener('click',async()=>{try{await db.auth.signOut();}finally{user=null;hideAdmin();toast('Anda telah keluar.');}});
  db.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_OUT'){user=null;hideAdmin();}
    if(event==='SIGNED_IN'&&session?.user){user=session.user;}
  });
  (async()=>{const {data}=await db.auth.getSession();if(data.session?.user){try{await verifyAdmin(data.session.user);user=data.session.user;showAdmin();await loadAdmin();}catch(_){await db.auth.signOut();hideAdmin();}}})();

  document.querySelectorAll('.admin-tab').forEach(button=>button.addEventListener('click',()=>{
    document.querySelectorAll('.admin-tab,.admin-page').forEach(el=>el.classList.remove('active'));
    button.classList.add('active');const page=$('admin-'+button.dataset.admin);if(page)page.classList.add('active');
  }));
  async function loadAdmin() {
    try {
      const [ev,tx,bu,ph,settingResult]=await Promise.all([
        fetchRows('dkm_events','created_at',false,500),fetchRows('dkm_finance_transactions','transaction_date',false,2000),
        fetchRows('dkm_budgets','created_at',false,1000),fetchRows('dkm_gallery','created_at',false,500),
        db.from('dkm_site_settings').select('*').eq('id',true).maybeSingle()
      ]);
      if(settingResult.error)throw settingResult.error;
      events=ev;transactions=tx;budgets=bu;photos=ph;settings=settingResult.data;
      $('adminEventCount').textContent=ev.length;$('adminTxCount').textContent=tx.length;$('adminPhotoCount').textContent=ph.length;
      setMessage('adminStatus','Data berhasil dimuat dari Supabase.');renderAdmin();renderPublic();
    } catch(err) {setMessage('adminStatus','Gagal memuat data: '+safeError(err));toast('Gagal memuat data admin.');}
  }
  function renderAdmin() {
    $('adminEventsList').innerHTML=events.map(e=>`<div class="admin-row"><div><b>${esc(e.title)}</b><small>${fmtDate(e.event_date)} · ${esc(e.category)} · ${e.published?'Publik':'Draft'}</small></div><div class="admin-actions"><button type="button" class="edit-btn" data-edit-event="${e.id}">Edit</button><button type="button" class="delete-btn" data-del-event="${e.id}">Hapus</button></div></div>`).join('')||'<p class="empty">Belum ada kegiatan.</p>';
    const opts='<option value="">Pilih kegiatan</option>'+events.map(e=>`<option value="${e.id}">${esc(e.title)}</option>`).join('');$('financeEvent').innerHTML=opts;$('budgetEvent').innerHTML=opts;
    $('adminFinanceList').innerHTML=transactions.map(t=>{const ev=events.find(x=>x.id===t.event_id);return `<div class="admin-row"><div><b>${t.transaction_type==='income'?'Pemasukan':'Pengeluaran'} · ${money(t.amount)}</b><small>${fmtDate(t.transaction_date)} · ${esc(t.category)} · ${esc(t.book_type==='kas'?'Kas Masjid':ev?.title||'Kegiatan')} · ${t.published?'Publik':'Privat'}</small><small>${esc(t.description)}</small></div><div class="admin-actions"><button type="button" class="edit-btn" data-edit-tx="${t.id}">Edit</button><button type="button" class="delete-btn" data-del-tx="${t.id}">Hapus</button></div></div>`;}).join('')||'<p class="empty">Belum ada transaksi.</p>';
    const cash=transactions.filter(t=>t.book_type==='kas');const totalIn=cash.filter(t=>t.transaction_type==='income').reduce((s,t)=>s+Number(t.amount),0);const totalOut=cash.filter(t=>t.transaction_type==='expense').reduce((s,t)=>s+Number(t.amount),0);
    $('financeSummaryAdmin').textContent='Saldo kas masjid: '+money(totalIn-totalOut)+' · Pemasukan '+money(totalIn)+' · Pengeluaran '+money(totalOut);
    $('adminBudgetList').innerHTML=budgets.map(b=>`<div class="admin-row"><div><b>${esc(b.name)} · ${money(b.planned_amount)}</b><small>${esc(events.find(e=>e.id===b.event_id)?.title||'Kegiatan')} · ${esc(b.volume||'')}</small></div><div class="admin-actions"><button type="button" class="edit-btn" data-edit-budget="${b.id}">Edit</button><button type="button" class="delete-btn" data-del-budget="${b.id}">Hapus</button></div></div>`).join('')||'<p class="empty">Belum ada RAB.</p>';
    $('adminGalleryList').innerHTML=photos.map(p=>`<div class="admin-row"><div><b>${esc(p.title)}</b><small>${esc(p.album||'Album umum')} · ${p.published?'Publik':'Privat'}</small></div><div class="admin-actions"><button type="button" class="edit-btn" data-edit-photo="${p.id}">Edit</button><button type="button" class="delete-btn" data-del-photo="${p.id}">Hapus</button></div></div>`).join('')||'<p class="empty">Belum ada foto.</p>';
  }

  // Kegiatan: tambah, edit, hapus.
  const resetEvent=()=>{$('eventForm').reset();$('eventId').value='';$('eventPublished').checked=true;$('eventLocation').value='Masjid Jami Al-Ishlah';};
  $('eventReset').addEventListener('click',resetEvent);
  $('eventForm').addEventListener('submit',async e=>{e.preventDefault();const id=$('eventId').value;const payload={title:$('eventTitle').value.trim(),category:$('eventCategory').value,event_date:$('eventDate').value||null,event_time:$('eventTime').value||null,location:$('eventLocation').value.trim(),description:$('eventDescription').value.trim(),published:$('eventPublished').checked,updated_at:new Date().toISOString()};
    try{const q=id?db.from('dkm_events').update(payload).eq('id',id):db.from('dkm_events').insert(payload);const {error}=await q;if(error)throw error;resetEvent();await loadAdmin();toast('Kegiatan berhasil disimpan.');}catch(err){toast('Gagal menyimpan kegiatan: '+safeError(err));}});
  $('adminEventsList').addEventListener('click',async e=>{const edit=e.target.dataset.editEvent,del=e.target.dataset.delEvent;if(edit){const x=events.find(v=>v.id===edit);if(!x)return;$('eventId').value=x.id;$('eventTitle').value=x.title;$('eventCategory').value=x.category;$('eventDate').value=x.event_date||'';$('eventTime').value=(x.event_time||'').slice(0,5);$('eventLocation').value=x.location||'';$('eventDescription').value=x.description||'';$('eventPublished').checked=x.published;document.querySelector('[data-admin="events"]').click();$('eventTitle').focus();}if(del&&confirm('Hapus kegiatan ini beserta transaksi dan RAB yang terkait?')){const {error}=await db.from('dkm_events').delete().eq('id',del);if(error)toast(safeError(error));else{await loadAdmin();toast('Kegiatan dihapus.');}}});

  // Transaksi: tambah/edit/hapus, menjaga pemisahan kas dan buku kegiatan.
  const txId=ensureHidden($('financeForm'),'financeTxId');
  const resetFinance=()=>{$('financeForm').reset();txId.value='';$('financeDate').value=today();$('financeBook').value='kas';$('financeEvent').disabled=true;$('financeEvent').value='';};
  $('financeBook').addEventListener('change',()=>$('financeEvent').disabled=$('financeBook').value==='kas');
  $('financeForm').addEventListener('submit',async e=>{e.preventDefault();const book=$('financeBook').value,eventId=$('financeEvent').value;if(book==='event'&&!eventId){toast('Pilih kegiatan untuk pembukuan kegiatan.');return;}const payload={book_type:book,event_id:book==='event'?eventId:null,transaction_type:$('financeType').value,transaction_date:$('financeDate').value,category:$('financeCategory').value.trim(),description:$('financeDescription').value.trim(),amount:Number($('financeAmount').value),note:$('financeNote').value.trim(),published:$('financePublished').checked};if(!payload.amount||payload.amount<1){toast('Nominal harus lebih dari nol.');return;}
    try{const q=txId.value?db.from('dkm_finance_transactions').update({...payload,updated_at:new Date().toISOString()}).eq('id',txId.value):db.from('dkm_finance_transactions').insert(payload);const {error}=await q;if(error)throw error;resetFinance();await loadAdmin();toast('Transaksi berhasil disimpan.');}catch(err){toast('Gagal menyimpan transaksi: '+safeError(err));}});
  $('adminFinanceList').addEventListener('click',async e=>{const edit=e.target.dataset.editTx,del=e.target.dataset.delTx;if(edit){const t=transactions.find(x=>x.id===edit);if(!t)return;txId.value=t.id;$('financeBook').value=t.book_type;$('financeEvent').disabled=t.book_type==='kas';$('financeEvent').value=t.event_id||'';$('financeType').value=t.transaction_type;$('financeDate').value=t.transaction_date;$('financeCategory').value=t.category;$('financeDescription').value=t.description;$('financeAmount').value=t.amount;$('financeNote').value=t.note||'';$('financePublished').checked=t.published;document.querySelector('[data-admin="finance"]').click();$('financeCategory').focus();}if(del&&confirm('Hapus transaksi ini?')){const {error}=await db.from('dkm_finance_transactions').delete().eq('id',del);if(error)toast(safeError(error));else{await loadAdmin();toast('Transaksi dihapus.');}}});

  // RAB: tambah/edit/hapus.
  const budgetId=ensureHidden($('budgetForm'),'budgetId');
  $('budgetForm').addEventListener('submit',async e=>{e.preventDefault();const payload={event_id:$('budgetEvent').value,name:$('budgetName').value.trim(),volume:$('budgetVolume').value.trim(),planned_amount:Number($('budgetAmount').value)};if(!payload.event_id){toast('Pilih kegiatan untuk RAB.');return;}try{const q=budgetId.value?db.from('dkm_budgets').update(payload).eq('id',budgetId.value):db.from('dkm_budgets').insert(payload);const {error}=await q;if(error)throw error;$('budgetForm').reset();budgetId.value='';await loadAdmin();toast('Pos RAB berhasil disimpan.');}catch(err){toast('Gagal menyimpan RAB: '+safeError(err));}});
  $('adminBudgetList').addEventListener('click',async e=>{const edit=e.target.dataset.editBudget,del=e.target.dataset.delBudget;if(edit){const b=budgets.find(x=>x.id===edit);if(!b)return;budgetId.value=b.id;$('budgetEvent').value=b.event_id;$('budgetName').value=b.name;$('budgetVolume').value=b.volume||'';$('budgetAmount').value=b.planned_amount;document.querySelector('[data-admin="finance"]').click();$('budgetName').focus();}if(del&&confirm('Hapus pos RAB ini?')){const {error}=await db.from('dkm_budgets').delete().eq('id',del);if(error)toast(safeError(error));else{await loadAdmin();toast('Pos RAB dihapus.');}}});

  // Galeri: unggah, edit metadata/ganti gambar, hapus.
  const photoId=ensureHidden($('galleryForm'),'photoId');
  $('galleryForm').addEventListener('submit',async e=>{e.preventDefault();const file=$('photoFile').files[0],id=photoId.value;const payload={title:$('photoTitle').value.trim(),album:$('photoAlbum').value.trim(),published:$('photoPublished').checked};if(!id&&!file){toast('Pilih foto yang akan diunggah.');return;}if(file&&!['image/jpeg','image/png','image/webp'].includes(file.type)){toast('Format foto harus JPG, PNG, atau WebP.');return;}if(file&&file.size>8*1024*1024){toast('Ukuran foto maksimal 8 MB.');return;}
    let newPath=null;try{if(file){newPath=Date.now()+'-'+file.name.toLowerCase().replace(/[^a-z0-9.-]/g,'-');const up=await db.storage.from('dkm-gallery').upload(newPath,file,{upsert:false,contentType:file.type});if(up.error)throw up.error;}
      if(id){const old=photos.find(p=>p.id===id);const update={...payload};if(newPath)update.storage_path=newPath;const {error}=await db.from('dkm_gallery').update(update).eq('id',id);if(error)throw error;if(newPath&&old?.storage_path)await db.storage.from('dkm-gallery').remove([old.storage_path]);}
      else {const {error}=await db.from('dkm_gallery').insert({...payload,storage_path:newPath});if(error)throw error;}
      $('galleryForm').reset();photoId.value='';$('photoFile').required=true;await loadAdmin();toast(id?'Foto berhasil diperbarui.':'Foto berhasil diunggah.');
    }catch(err){if(newPath)await db.storage.from('dkm-gallery').remove([newPath]);toast('Gagal menyimpan foto: '+safeError(err));}});
  $('adminGalleryList').addEventListener('click',async e=>{const edit=e.target.dataset.editPhoto,del=e.target.dataset.delPhoto;if(edit){const p=photos.find(x=>x.id===edit);if(!p)return;photoId.value=p.id;$('photoTitle').value=p.title;$('photoAlbum').value=p.album||'';$('photoPublished').checked=p.published;$('photoFile').required=false;document.querySelector('[data-admin="gallery"]').click();$('photoTitle').focus();}if(del&&confirm('Hapus foto ini secara permanen?')){const p=photos.find(x=>x.id===del);try{if(p?.storage_path){const rm=await db.storage.from('dkm-gallery').remove([p.storage_path]);if(rm.error)throw rm.error;}const {error}=await db.from('dkm_gallery').delete().eq('id',del);if(error)throw error;await loadAdmin();toast('Foto dihapus.');}catch(err){toast('Gagal menghapus foto: '+safeError(err));}}});
  $('photoFile').addEventListener('change',()=>{$('photoFile').required=!photoId.value;});

  $('donationForm').addEventListener('submit',async e=>{e.preventDefault();const payload={id:true,donation_title:$('donationTitle').value.trim(),donation_description:$('donationDescription').value.trim(),donation_account:$('donationAccount').value.trim(),donation_recipient:$('donationRecipient').value.trim(),updated_at:new Date().toISOString()};try{const {error}=await db.from('dkm_site_settings').upsert(payload,{onConflict:'id'});if(error)throw error;settings=payload;renderSettings();toast('Informasi donasi berhasil disimpan.');}catch(err){toast('Gagal menyimpan informasi donasi: '+safeError(err));}});

  // Laporan dapat dicetak dan diekspor, dengan filter pembukuan.
  let printFilter='all';
  const printButton=$('printFinance');
  const filter=document.createElement('select');filter.id='financeReportFilter';filter.className='report-filter';filter.innerHTML='<option value="all">Semua pembukuan</option><option value="kas">Kas masjid</option><option value="event">Keuangan kegiatan</option>';
  printButton.parentElement.prepend(filter);
  filter.addEventListener('change',()=>{printFilter=filter.value;});
  printButton.addEventListener('click',()=>{const original=transactions;transactions=original.filter(t=>printFilter==='all'||t.book_type===printFilter);window.print();transactions=original;});
  $('exportFinance').addEventListener('click',()=>{const rows=[['Tanggal','Pembukuan','Kegiatan','Jenis','Kategori','Keterangan','Nominal','Status publikasi'],...transactions.filter(t=>printFilter==='all'||t.book_type===printFilter).map(t=>[t.transaction_date,t.book_type,events.find(e=>e.id===t.event_id)?.title||'Kas Masjid',t.transaction_type,t.category,t.description,t.amount,t.published?'Publik':'Privat'])];const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='laporan-keuangan-dkm-'+today()+'.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);});
  loadPublic();
})();
