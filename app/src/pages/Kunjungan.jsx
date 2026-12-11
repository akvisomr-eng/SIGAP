import React from 'react';
import VisitDashboard from '../components/VisitDashboard.jsx';

// Provinsi — pantau seluruh pipeline kunjungan + tetapkan batas biaya per daerah (menu Keuangan juga terhubung)
export default function Kunjungan() {
  return <VisitDashboard level="provinsi" />;
}
