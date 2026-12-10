import React from 'react';
import { Routes, Route } from 'react-router-dom';
import RequireAuth from './components/RequireAuth.jsx';
import RequireRole from './components/RequireRole.jsx';
import { PROVINCE_ROLES, DPC_ROLES, PAC_ROLES, RELAWAN_ROLES } from './lib/auth.jsx';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MasterKabkota from './pages/MasterKabkota.jsx';
import Dpt from './pages/Dpt.jsx';
import DptTps from './pages/DptTps.jsx';
import PetaPolitik from './pages/PetaPolitik.jsx';
import Organisasi from './pages/Organisasi.jsx';
import TimSukses from './pages/TimSukses.jsx';
import Pengguna from './pages/Pengguna.jsx';
import Program from './pages/Program.jsx';
import Keuangan from './pages/Keuangan.jsx';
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

import DpcApp from './dpc/DpcApp.jsx';
import PacApp from './pac/PacApp.jsx';
import RelawanApp from './relawan/RelawanApp.jsx';

const PROVINCE_ONLY = ['super_admin', 'national_admin'];

export default function App() {
  return (
    <Routes>
      {/* Portal lapisan bawah — masing-masing terkunci per peran */}
      <Route path="/dpc" element={<RequireAuth><RequireRole allow={DPC_ROLES}><DpcApp /></RequireRole></RequireAuth>} />
      <Route path="/pac" element={<RequireAuth><RequireRole allow={PAC_ROLES}><PacApp /></RequireRole></RequireAuth>} />
      <Route path="/relawan" element={<RequireAuth><RequireRole allow={RELAWAN_ROLES}><RelawanApp /></RequireRole></RequireAuth>} />

      {/* Aplikasi provinsi (super admin dashboard dkk.) */}
      <Route element={<RequireAuth><RequireRole allow={PROVINCE_ROLES}><Layout /></RequireRole></RequireAuth>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/master-kabkota" element={<MasterKabkota />} />
        <Route path="/dpt" element={<Dpt />} />
        <Route path="/dpt-tps" element={<DptTps />} />
        <Route path="/peta-politik" element={<PetaPolitik />} />
        <Route path="/organisasi" element={<Organisasi />} />
        <Route path="/tim-sukses" element={<TimSukses />} />
        <Route path="/pengguna" element={<RequireRole allow={PROVINCE_ONLY}><Pengguna /></RequireRole>} />
        <Route path="/program" element={<Program />} />
        <Route path="/keuangan" element={<Keuangan />} />
        <Route path="/aspirasi" element={<Aspirasi />} />
        <Route path="/usulan-program" element={<UsulanProgram />} />
        <Route path="/forecast" element={<Forecast />} />
        <Route path="/tps-realtime" element={<TPSRealtime />} />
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
