import React from 'react';
import { useOutletContext } from 'react-router-dom';
import VisitDashboard from '../components/VisitDashboard.jsx';

// PAC — "menu biaya" tingkat kecamatan: verifikasi biaya kunjungan ≤ batas daerah + pipeline rekrut wilayah ini.
// Biaya di atas batas PAC otomatis hanya bisa disetujui DPC (lihat catatan di panel).
export default function PacKunjungan() {
  const { kab, kecamatan } = useOutletContext();
  return <VisitDashboard level="pac" kabId={kab.id} kecamatan={kecamatan} />;
}
