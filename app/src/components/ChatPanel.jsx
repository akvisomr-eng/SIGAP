// ChatPanel.jsx — Komunikasi SIGAP: chat antar relawan (DM) & chat grup.
// LIVE: ops.conversation / ops.conversation_member / ops.message (+ RLS member-only,
//       realtime postgres_changes pada ops.message). DEMO: localStorage.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { notify, Modal, Field } from './ui.jsx';
import { demoMode, schemaTable, supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { useRealtime } from '../lib/useRealtime.js';

const LS_DEMO_CHAT = 'sigap_demo_chat';
const loadDemo = () => {
  try { const raw = localStorage.getItem(LS_DEMO_CHAT); if (raw) return JSON.parse(raw); } catch {}
  const seed = {
    conversations: [
      { id: 'demo-g1', kind: 'group', title: 'Grup Saksi Mojosari-4 [contoh]', created_by: 'demo', created_at: new Date(Date.now() - 86400000).toISOString() },
      { id: 'demo-d1', kind: 'dm', title: null, created_by: 'demo', created_at: new Date(Date.now() - 3600000).toISOString() },
    ],
    members: [
      { conversation_id: 'demo-g1', user_id: 'me', role: 'admin', last_read_at: null },
      { conversation_id: 'demo-d1', user_id: 'me', role: 'member', last_read_at: null },
    ],
    messages: [
      { id: 'm1', conversation_id: 'demo-g1', sender_id: 'teman', sender_name: '[CONTOH] Saksi A', body: 'C1 Plano sudah difoto. Ada selisih 3 suara PARPOL X.', created_at: new Date(Date.now() - 7200000).toISOString() },
      { id: 'm2', conversation_id: 'demo-g1', sender_id: 'me', sender_name: 'Saya', body: 'Tahan tanda tangan, tulis keberatan. Lapor DPC.', created_at: new Date(Date.now() - 7000000).toISOString() },
      { id: 'm3', conversation_id: 'demo-d1', sender_id: 'teman', sender_name: '[CONTOH] DPC Mojokerto', body: 'Besok jam 09.00 koordinasi di sekretariat DPC.', created_at: new Date(Date.now() - 1800000).toISOString() },
    ],
  };
  try { localStorage.setItem(LS_DEMO_CHAT, JSON.stringify(seed)); } catch {}
  return seed;
};
const saveDemo = (s) => { try { localStorage.setItem(LS_DEMO_CHAT, JSON.stringify(s)); } catch {} };

export default function ChatPanel({ compact = false }) {
  const { session, role } = useAuth();
  const meId = session?.user?.id || 'me';
  const meName = session?.user?.email?.split('@')[0] || (demoMode ? 'Anda (relawan)' : 'Saya');

  const [conversations, setConversations] = useState([]);
  const [members, setMembers] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [unread, setUnread] = useState({});
  const [showNew, setShowNew] = useState(null); // 'dm' | 'group' | null
  const [query, setQuery] = useState('');
  const [groupTitle, setGroupTitle] = useState('');
  const [picked, setPicked] = useState([]);
  const [mobileThread, setMobileThread] = useState(false);
  const listRef = useRef(null);

  // ---------- Muat daftar percakapan ----------
  const reloadConversations = useCallback(async () => {
    if (demoMode) { const s = loadDemo(); setConversations(s.conversations); setMembers(s.members); setProfiles([{ user_id: 'teman', full_name: '[CONTOH] Kontak' }]); return; }
    if (!session?.user?.id) return;
    const { data: myMem, error: e1 } = await schemaTable('ops', 'conversation_member').select('conversation_id, role, last_read_at').eq('user_id', session.user.id);
    if (e1) { notify('Chat belum tersedia di server (migrasi 20261210210000 belum diterapkan?): ' + e1.message, 'error'); return; }
    const ids = (myMem || []).map((m) => m.conversation_id);
    if (!ids.length) { setConversations([]); setMembers([]); return; }
    const { data: convs } = await schemaTable('ops', 'conversation').select('*').in('id', ids).order('created_at', { ascending: false });
    const { data: mems } = await schemaTable('ops', 'conversation_member').select('conversation_id, user_id, role, last_read_at').in('conversation_id', ids);
    setConversations(convs || []);
    setMembers(mems || []);
    const userIds = [...new Set((mems || []).map((m) => m.user_id))];
    if (userIds.length) { const { data: prof } = await schemaTable('core', 'profile').select('user_id, full_name, phone').in('user_id', userIds); setProfiles(prof || []); }
    // Hitung belum dibaca per percakapan (pesan setelah last_read_at saya)
    const counts = await Promise.all((myMem || []).map(async (m) => {
      let q = schemaTable('ops', 'message').select('id', { count: 'exact', head: true }).eq('conversation_id', m.conversation_id);
      if (m.last_read_at) q = q.gt('created_at', m.last_read_at);
      const { count } = await q;
      return [m.conversation_id, count || 0];
    }));
    setUnread(Object.fromEntries(counts));
  }, [session?.user?.id]);

  useEffect(() => { reloadConversations(); }, [reloadConversations]);

  // ---------- Muat pesan percakapan aktif ----------
  const reloadMessages = useCallback(async () => {
    if (activeId == null) { setMessages([]); return; }
    if (demoMode) { const s = loadDemo(); setMessages(s.messages.filter((m) => String(m.conversation_id) === String(activeId))); return; }
    const { data, error } = await schemaTable('ops', 'message').select('*').eq('conversation_id', activeId).order('created_at', { ascending: true }).limit(500);
    if (!error) setMessages(data || []);
  }, [activeId]);

  useEffect(() => { reloadMessages(); }, [reloadMessages]);

  // Realtime pesan masuk
  useRealtime([{ schema: 'ops', table: 'message' }], () => { reloadMessages(); reloadConversations(); });

  useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [messages.length]);

  // Tandai dibaca saat membuka percakapan
  useEffect(() => {
    if (activeId == null) return;
    setUnread((u) => ({ ...u, [activeId]: 0 }));
    if (demoMode) return;
    schemaTable('ops', 'conversation_member').update({ last_read_at: new Date().toISOString() }).eq('conversation_id', activeId).eq('user_id', meId).then(() => {});
  }, [activeId, messages.length, meId]);

  const profileName = useCallback((id) => profiles.find((p) => p.user_id === id)?.full_name || (id === meId ? meName : (id === 'teman' ? '[CONTOH] Kontak' : String(id).slice(0, 8))), [profiles, meId, meName]);

  const convTitle = useCallback((c) => {
    if (c.title) return c.title;
    if (c.kind === 'dm') {
      const other = members.find((m) => String(m.conversation_id) === String(c.id) && m.user_id !== meId);
      return other ? profileName(other.user_id) : 'Percakapan pribadi';
    }
    return 'Grup';
  }, [members, meId, profileName]);

  const convMembers = useCallback((c) => members.filter((m) => String(m.conversation_id) === String(c.id)), [members]);

  const send = async () => {
    const body = draft.trim();
    if (!body || activeId == null) return;
    setDraft('');
    if (demoMode) {
      const s = loadDemo();
      s.messages.push({ id: 'm' + Date.now(), conversation_id: activeId, sender_id: 'me', sender_name: 'Saya', body, created_at: new Date().toISOString() });
      saveDemo(s); reloadMessages(); return;
    }
    const { error } = await schemaTable('ops', 'message').insert({ conversation_id: activeId, body });
    if (error) { notify('Gagal kirim: ' + error.message + ' (pesan TIDAK terkirim — coba lagi)', 'error'); setDraft(body); return; }
    reloadMessages();
  };

  const deleteMessage = async (m) => {
    if (demoMode) { const s = loadDemo(); s.messages = s.messages.filter((x) => x.id !== m.id); saveDemo(s); reloadMessages(); return; }
    const { error } = await schemaTable('ops', 'message').delete().eq('id', m.id);
    if (error) notify('Gagal hapus: ' + error.message, 'error'); else reloadMessages();
  };

  // ---------- Buat percakapan baru ----------
  const [directory, setDirectory] = useState([]);
  useEffect(() => {
    if (!showNew) return;
    (async () => {
      if (demoMode) { setDirectory([{ user_id: 'teman', full_name: '[CONTOH] Kontak', phone: '' }]); return; }
      const { data } = await schemaTable('core', 'profile').select('user_id, full_name, phone, email').eq('is_active', true).limit(100);
      setDirectory((data || []).filter((p) => p.user_id !== meId));
    })();
  }, [showNew, meId]);

  const filteredDir = directory.filter((p) => !query || `${p.full_name || ''} ${p.email || ''} ${p.phone || ''}`.toLowerCase().includes(query.toLowerCase()));

  const createConversation = async () => {
    if (showNew === 'group' && groupTitle.trim().length < 3) { notify('Nama grup ≥3 karakter', 'error'); return; }
    if (showNew === 'dm' && picked.length !== 1) { notify('Pilih 1 kontak untuk DM', 'error'); return; }
    if (showNew === 'group' && picked.length < 1) { notify('Pilih minimal 1 anggota', 'error'); return; }
    if (demoMode) {
      const s = loadDemo();
      const id = 'demo-' + Date.now();
      s.conversations.unshift({ id, kind: showNew, title: showNew === 'group' ? groupTitle.trim() : null, created_by: 'me', created_at: new Date().toISOString() });
      s.members.push({ conversation_id: id, user_id: 'me', role: 'admin', last_read_at: null });
      for (const p of picked) s.members.push({ conversation_id: id, user_id: p.user_id || p, role: 'member', last_read_at: null });
      saveDemo(s); setShowNew(null); setPicked([]); setGroupTitle(''); setQuery(''); reloadConversations(); setActiveId(id); return;
    }
    const { data: conv, error: e1 } = await schemaTable('ops', 'conversation').insert({ kind: showNew, title: showNew === 'group' ? groupTitle.trim() : null, scope_level: 'jaringan' }).select().single();
    if (e1) { notify('Gagal buat percakapan: ' + e1.message, 'error'); return; }
    const rows = [{ conversation_id: conv.id, user_id: meId, role: 'admin' }, ...picked.map((p) => ({ conversation_id: conv.id, user_id: p.user_id || p, role: 'member' }))];
    const { error: e2 } = await schemaTable('ops', 'conversation_member').insert(rows);
    if (e2) { notify('Percakapan dibuat tapi anggota gagal ditambah: ' + e2.message, 'error'); }
    setShowNew(null); setPicked([]); setGroupTitle(''); setQuery('');
    await reloadConversations();
    setActiveId(conv.id);
    notify(showNew === 'dm' ? 'Percakapan pribadi dibuat ✓' : `Grup “${conv.title}” dibuat ✓`);
  };

  const active = conversations.find((c) => String(c.id) === String(activeId)) || null;
  const activeMembers = active ? convMembers(active) : [];

  return (
    <div className={'chat-wrap' + (compact ? ' compact' : '')}>
      {/* ===== Daftar percakapan ===== */}
      <aside className={'chat-list' + (mobileThread ? ' hidden-mobile' : '')}>
        <div className="chat-list-head">
          <b>💬 Komunikasi</b>
          <span style={{ display: 'inline-flex', gap: 6 }}>
            <button className="btn secondary small" title="Chat pribadi (DM)" onClick={() => { setShowNew('dm'); setPicked([]); setQuery(''); }}>+ DM</button>
            <button className="btn secondary small" title="Buat grup" onClick={() => { setShowNew('group'); setPicked([]); setQuery(''); setGroupTitle(''); }}>+ Grup</button>
          </span>
        </div>
        {conversations.length === 0 && <p className="mut small" style={{ padding: 10 }}>Belum ada percakapan. Klik <b>+ DM</b> atau <b>+ Grup</b> — mis. “Grup Saksi TPS 12 Mojoanyar”.</p>}
        {conversations.map((c) => {
          const un = unread[c.id] || 0;
          return (
            <button key={c.id} className={'chat-item' + (String(c.id) === String(activeId) ? ' active' : '')} onClick={() => { setActiveId(c.id); setMobileThread(true); }}>
              <span className="chat-avatar">{c.kind === 'dm' ? '👤' : '👥'}</span>
              <span className="chat-item-body">
                <b>{convTitle(c)}</b>
                <small>{c.kind === 'dm' ? 'Pribadi' : `${activeMembers.length || convMembers(c).length} anggota`}</small>
              </span>
              {un > 0 && <span className="chat-unread">{un}</span>}
            </button>
          );
        })}
        <p className="mut" style={{ fontSize: 10, padding: 10 }}>Pesan tersimpan di server dengan RLS (hanya anggota) &amp; tersinkron realtime. Jangan sebar data warga/hoaks — gunakan kanal resmi.</p>
      </aside>

      {/* ===== Ruang obrolan ===== */}
      <section className={'chat-thread' + (!mobileThread ? ' hidden-mobile' : '')}>
        {!active && <div className="chat-empty"><div style={{ fontSize: 40 }}>💬</div><p>Pilih percakapan, atau mulai yang baru.</p><p className="mut small">Koordinasi relawan–saksi–DPC jadi satu layar — tidak perlu pindah aplikasi.</p></div>}
        {active && (
          <>
            <header className="chat-thread-head">
              <button className="btn secondary small back-mobile" onClick={() => setMobileThread(false)}>←</button>
              <div><b>{convTitle(active)}</b><small>{activeMembers.length} anggota{active.kind === 'dm' ? ' • pribadi' : ''}</small></div>
            </header>
            <div className="chat-messages" ref={listRef}>
              {messages.map((m) => {
                const mine = String(m.sender_id) === String(meId);
                return (
                  <div key={m.id} className={'chat-bubble-row' + (mine ? ' mine' : '')}>
                    <div className={'chat-bubble' + (mine ? ' mine' : '')}>
                      {!mine && <small className="chat-sender">{m.sender_name || profileName(m.sender_id)}</small>}
                      <div>{m.body}</div>
                      <small className="chat-time">{new Date(m.created_at).toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}{mine && <button className="chat-del" title="Hapus pesan" onClick={() => deleteMessage(m)}>×</button>}</small>
                    </div>
                  </div>
                );
              })}
              {messages.length === 0 && <p className="mut small" style={{ textAlign: 'center', marginTop: 30 }}>Belum ada pesan — mulai koordinasi.</p>}
            </div>
            <footer className="chat-input">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Tulis pesan… (Enter = kirim)" aria-label="Tulis pesan" />
              <button className="btn" onClick={send} disabled={!draft.trim()}>Kirim</button>
            </footer>
          </>
        )}
      </section>

      {/* ===== Modal buat percakapan ===== */}
      {showNew && (
        <Modal title={showNew === 'dm' ? 'Percakapan Pribadi Baru' : 'Grup Baru'} onClose={() => setShowNew(null)} footer={(
          <>
            <button className="btn secondary" onClick={() => setShowNew(null)}>Batal</button>
            <button className="btn" onClick={createConversation}>{showNew === 'dm' ? 'Mulai DM' : 'Buat Grup'}</button>
          </>
        )}>
          {showNew === 'group' && <Field label="Nama grup"><input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} placeholder="mis. Grup Saksi TPS 12 Mojoanyar" autoFocus /></Field>}
          <Field label={showNew === 'dm' ? 'Pilih kontak' : 'Tambahkan anggota'}><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama/email/HP…" /></Field>
          <div style={{ maxHeight: 260, overflowY: 'auto', display: 'grid', gap: 6, marginTop: 8 }}>
            {filteredDir.map((p) => {
              const id = p.user_id;
              const on = picked.some((x) => (x.user_id || x) === id);
              return (
                <label key={id} className="chat-pick">
                  <input type={showNew === 'dm' ? 'radio' : 'checkbox'} name="chat-pick" checked={on} onChange={() => setPicked((arr) => (showNew === 'dm' ? [p] : on ? arr.filter((x) => (x.user_id || x) !== id) : [...arr, p]))} />
                  <span><b>{p.full_name || p.email || '(tanpa nama)'}</b><small className="mut">{p.phone || p.email || ''}</small></span>
                </label>
              );
            })}
            {filteredDir.length === 0 && <p className="mut small">Tidak ada pengguna cocok. Daftarkan dulu lewat Pengguna &amp; Peran.</p>}
          </div>
        </Modal>
      )}
    </div>
  );
}
