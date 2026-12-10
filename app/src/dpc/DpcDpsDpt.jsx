import React from 'react';
import DpsDptView from '../components/DpsDptView.jsx';

// DPS & DPT per TPS — lensa DPC (kab/kota). Edit terbuka untuk peran provinsi/ DPC; PAC mode baca.
export default function DpcDpsDpt() {
  return <DpsDptView mode="dpc" />;
}
