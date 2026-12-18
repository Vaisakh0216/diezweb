import React, { useMemo } from 'react';
import { ApiProvider, useAuth, useMeta } from '../context.jsx';
import makeScreeningsApi from '../screeningsApi.js';
import Cases from './Cases.jsx';

// one tab per source system; IFZA and DTEC requests come through DSO (see DSO_GROUP in server/terms.js)
export const SYSTEMS = [
  { id: 'dafz-dcc', label: 'DAFZ/DCC', bus: ['DAFZ', 'DCC'] },
  { id: 'dso', label: 'DSO', bus: ['DSO', 'IFZA', 'DTEC'] },
];

/** Screenings: the Cases page itself, split by source system and running on dummy data (screeningsApi.js). */
export default function Screenings() {
  const { user } = useAuth();
  const meta = useMeta();
  const api = useMemo(() => makeScreeningsApi(user, meta, SYSTEMS), [user, meta]);
  return <ApiProvider value={api}><Cases systems={SYSTEMS} /></ApiProvider>;
}
