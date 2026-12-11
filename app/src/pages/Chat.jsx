import React from 'react';
import ChatPanel from '../components/ChatPanel.jsx';

// Halaman Komunikasi — dipakai ketiga konsol (provinsi / DPC / PAC)
export default function Chat() {
  return (
    <>
      <div className="alert info" style={{ marginBottom: 10 }}>
        <b>💬 Komunikasi SIGAP.</b> Chat pribadi (DM) &amp; chat grup antar relawan–saksi–kader–DPC–DPW — satu jaringan, tersinkron <b>real-time</b>, hanya anggota yang bisa membaca (RLS). Koordinasi lapangan jangan lewat grup publik yang tidak resmi.
      </div>
      <ChatPanel />
    </>
  );
}
