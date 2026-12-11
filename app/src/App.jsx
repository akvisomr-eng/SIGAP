import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import RequireAuth from './components/RequireAuth.jsx';
import RequireRole from './components/RequireRole.jsx';
import { PROVINCE_ROLES, DPC_ROLES, PAC_ROLES, RELAWAN_ROLES } from './lib/auth.jsx';
import Layout from './components/Layout.jsx';
import ProvinceGate from './components/ProvinceGate.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MasterKabkota from './pages/MasterKabkota.jsx';
import Dpt from './pages/Dpt.jsx';
import DptTps from './pages/DptTps.jsx';
import PetaPolitik from './pages/PetaPolitik.jsx';
import Organisasi from './pages/Organisasi.jsx';
import Chat from './pages/Chat.jsx';
import TimSukses from './pages/TimSukses.jsx';
import Pengguna from './pages/Pengguna.jsx';
import Program from './pages/Program.jsx';
import Keuangan from './pages/Keuangan.jsx';
import Kunjungan from './pages/Kunjungan.jsx';
import IntegrasiVoting from './pages/IntegrasiVoting.jsx';
import CommandCenter from './pages/CommandCenter.jsx';
import Gotv from './pages/Gotv.jsx';
import TargetTps from './pages/TargetTps.jsx';
import SkorRelawan from './pages/SkorRelawan.jsx';
import Aspirasi from './pages/Aspirasi.jsx';
import UsulanProgram from './pages/UsulanProgram.jsx';
import Forecast from './pages/Forecast.jsx';
import TPSRealtime from './pages/TPSRealtime.jsx';
import AIWarRoom from './pages/AIWarRoom.jsx';
import Regulasi from './pages/Regulasi.jsx';
import Kampanye from './pages/Kampanye.jsx';
import Laporan from './pages/Laporan.jsx';
import ReportPreview from './pages/ReportPreview.jsx';
import Pengaturan from './pages/Pengaturan.jsx';

import DpcShell from './dpc/DpcShell.jsx';
import DpcRingkasan from './dpc/DpcRingkasan.jsx';
import DpcPeta from './dpc/DpcPeta.jsx';
import DpcProgram from './dpc/DpcProgram.jsx';
import DpcKeuangan from './dpc/DpcKeuangan.jsx';
import DpcKunjungan from './dpc/DpcKunjungan.jsx';
import DpcUsulan from './dpc/DpcUsulan.jsx';
import DpcTim from './dpc/DpcTim.jsx';
import DpcTps from './dpc/DpcTps.jsx';
import DpcDpsDpt from './dpc/DpcDpsDpt.jsx';
import DpcAspirasi from './dpc/DpcAspirasi.jsx';
import DpcInsiden from './dpc/DpcInsiden.jsx';
import DpcOrganisasi from './dpc/DpcOrganisasi.jsx';
import PacShell from './pac/PacShell.jsx';
import PacRingkasan from './pac/PacRingkasan.jsx';
import PacCoklit from './pac/PacCoklit.jsx';
import PacKader from './pac/PacKader.jsx';
import PacTim from './pac/PacTim.jsx';
import PacPeta from './pac/PacPeta.jsx';
import PacProgram from './pac/PacProgram.jsx';
import PacUsulan from './pac/PacUsulan.jsx';
import PacTps from './pac/PacTps.jsx';
import PacDpsDpt from './pac/PacDpsDpt.jsx';
import PacInsiden from './pac/PacInsiden.jsx';
import PacOrganisasi from './pac/PacOrganisasi.jsx';
import PacLaporan from './pac/PacLaporan.jsx';
import PacKunjungan from './pac/PacKunjungan.jsx';
import RelawanApp from './relawan/RelawanApp.jsx';

const PROVINCE_ONLY = ['super_admin', 'national_admin'];

export default function App() {
  return (
    <Routes>
      {/* Portal lapisan bawah — masing-masing terkunci per peran */}
      <Route path="/dpc" element={<RequireAuth><RequireRole allow={DPC_ROLES}><DpcShell /></RequireRole></RequireAuth>}>
        <Route index element={<DpcRingkasan />} />
        <Route path="peta" element={<DpcPeta />} />
        <Route path="program" element={<DpcProgram />} />
        <Route path="keuangan" element={<DpcKeuangan />} />
        <Route path="kunjungan" element={<DpcKunjungan />} />
        <Route path="usulan" element={<DpcUsulan />} />
        <Route path="tim" element={<DpcTim />} />
        <Route path="tps" element={<DpcTps />} />
        <Route path="dps-dpt" element={<DpcDpsDpt />} />
        <Route path="aspirasi" element={<DpcAspirasi />} />
        <Route path="insiden" element={<DpcInsiden />} />
        <Route path="organisasi" element={<DpcOrganisasi />} />
        <Route path="chat" element={<Chat />} />
        <Route path="*" element={<Navigate to="/dpc" replace />} />
      </Route>
      <Route path="/pac" element={<RequireAuth><RequireRole allow={PAC_ROLES}><PacShell /></RequireRole></RequireAuth>}>
        <Route index element={<PacRingkasan />} />
        <Route path="coklit" element={<PacCoklit />} />
        <Route path="kader" element={<PacKader />} />
        <Route path="tim" element={<PacTim />} />
        <Route path="peta" element={<PacPeta />} />
        <Route path="program" element={<PacProgram />} />
        <Route path="usulan" element={<PacUsulan />} />
        <Route path="tps" element={<PacTps />} />
        <Route path="dps-dpt" element={<PacDpsDpt />} />
        <Route path="insiden" element={<PacInsiden />} />
        <Route path="organisasi" element={<PacOrganisasi />} />
        <Route path="chat" element={<Chat />} />
        <Route path="kunjungan" element={<PacKunjungan />} />
        <Route path="laporan" element={<PacLaporan />} />
        <Route path="*" element={<Navigate to="/pac" replace />} />
      </Route>
      <Route path="/relawan" element={<RequireAuth><RequireRole allow={RELAWAN_ROLES}><RelawanApp /></RequireRole></RequireAuth>} />

      {/* Aplikasi provinsi (super admin dashboard dkk.) */}
      <Route element={<RequireAuth><ProvinceGate /></RequireAuth>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/master-kabkota" element={<MasterKabkota />} />
        <Route path="/dpt" element={<Dpt />} />
        <Route path="/dpt-tps" element={<DptTps />} />
        <Route path="/peta-politik" element={<PetaPolitik />} />
        <Route path="/organisasi" element={<Organisasi />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/tim-sukses" element={<TimSukses />} />
        <Route path="/pengguna" element={<RequireRole allow={PROVINCE_ONLY}><Pengguna /></RequireRole>} />
        <Route path="/program" element={<Program />} />
        <Route path="/keuangan" element={<Keuangan />} />
        <Route path="/kunjungan" element={<Kunjungan />} />
        <Route path="/integrasi-evoting" element={<IntegrasiVoting />} />
        <Route path="/aspirasi" element={<Aspirasi />} />
        <Route path="/usulan-program" element={<UsulanProgram />} />
        <Route path="/forecast" element={<Forecast />} />
        <Route path="/tps-realtime" element={<TPSRealtime />} />
        <Route path="/command-center" element={<CommandCenter />} />
        <Route path="/gotv" element={<Gotv />} />
        <Route path="/target-tps" element={<TargetTps />} />
        <Route path="/skor-relawan" element={<SkorRelawan />} />
        <Route path="/ai" element={<AIWarRoom />} />
        <Route path="/regulasi" element={<Regulasi />} />
        <Route path="/kampanye" element={<Kampanye />} />
        <Route path="/laporan" element={<Laporan />} />
        <Route path="/laporan/:doc" element={<ReportPreview />} />
        <Route path="/pengaturan" element={<Pengaturan />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  );
}
