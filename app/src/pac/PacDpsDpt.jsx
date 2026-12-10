import React from 'react';
import DpsDptView from '../components/DpsDptView.jsx';

// DPS & DPT per TPS — lensa PAC (kecamatan). Mode baca: PAC coklit/usulan → DPC isi & verifikasi → DPW tetapkan.
export default function PacDpsDpt() {
  return <DpsDptView mode="pac" />;
}
