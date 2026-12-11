import React from 'react';
import { useOutletContext } from 'react-router-dom';
import VisitDashboard from '../components/VisitDashboard.jsx';

// DPC — verifikasi biaya wilayah (termasuk di atas batas PAC) + pipeline rekrut kab/kota ini
export default function DpcKunjungan() {
  const { kab, effRegency } = useOutletContext();
  return <VisitDashboard level="dpc" kabId={effRegency || kab.id} />;
}
