// PLACEHOLDER DATA for the quick search and the AI Agent (UI only). Replace with an API call when the feature is built.
// ownership: 'direct' | 'two' | 'three' · dates: YYYY-MM-DD · parent_* are null when the company is held directly
export const DUMMY_COMPANIES = [
  {
    license_no: 'DSO-100234', name: 'Falcon Crest Trading FZCO', activity: 'General Trading', incorporated: '2016-03-14',
    ownership: 'two', parent_name: 'Falcon Crest Holdings Ltd', parent_jurisdiction: 'United Kingdom', parent_listed: false,
    shareholders: 3, ubos: 2, license_renewed: '2026-03-10', last_edd: '2026-04-22', risk: 'High', root_causes: ['Jurisdiction', 'PEP'],
  },
  {
    license_no: 'DAFZ-204518', name: 'Blue Dune Logistics FZE', activity: 'Freight Forwarding and Warehousing', incorporated: '2019-09-02',
    ownership: 'direct', parent_name: null, parent_jurisdiction: null, parent_listed: null,
    shareholders: 1, ubos: 1, license_renewed: '2026-08-28', last_edd: '2025-11-05', risk: 'Medium High', root_causes: ['Industry'],
  },
  {
    license_no: 'DCC-330871', name: 'Orchid Gold & Jewellery LLC', activity: 'Precious Metals and Stones Trading', incorporated: '2013-06-25',
    ownership: 'three', parent_name: 'Orchid International Group PLC', parent_jurisdiction: 'Singapore', parent_listed: true,
    shareholders: 5, ubos: 4, license_renewed: '2026-06-18', last_edd: '2026-09-30', risk: 'High', root_causes: ['DNFBP', 'Nominee Shareholder', 'Adverse News'],
  },
  {
    license_no: 'DSO-118906', name: 'Nimbus Peak Technologies FZ-LLC', activity: 'Software Development', incorporated: '2021-01-19',
    ownership: 'two', parent_name: 'Nimbus Peak Inc.', parent_jurisdiction: 'United States', parent_listed: true,
    shareholders: 2, ubos: 1, license_renewed: '2026-01-12', last_edd: '2026-02-16', risk: 'Medium High', root_causes: ['Entity'],
  },
  {
    license_no: 'DAFZ-219045', name: 'Falcon Bay Aviation Services FZCO', activity: 'Aircraft Spare Parts Trading', incorporated: '2017-11-08',
    ownership: 'three', parent_name: 'Bay Aero Investments SA', parent_jurisdiction: 'Luxembourg', parent_listed: false,
    shareholders: 4, ubos: 3, license_renewed: '2025-11-03', last_edd: '2026-07-14', risk: 'High', root_causes: ['Suspicious Activities', 'Industry'],
  },
  // companies used by the dummy screenings and the Block list
  {
    license_no: 'DCC-337204', name: 'Palm Coast Foodstuff LLC', activity: 'Food and Beverage Trading', incorporated: '2018-05-21',
    ownership: 'direct', parent_name: null, parent_jurisdiction: null, parent_listed: null,
    shareholders: 2, ubos: 2, license_renewed: '2026-05-11', last_edd: '2025-12-08', risk: 'Medium High', root_causes: ['Industry'],
  },
  {
    license_no: 'DTEC-127733', name: 'Quartz Lane Robotics FZCO', activity: 'Robotics Research and Development', incorporated: '2022-02-07',
    ownership: 'direct', parent_name: null, parent_jurisdiction: null, parent_listed: null,
    shareholders: 2, ubos: 1, license_renewed: '2026-02-03', last_edd: '2026-03-19', risk: 'Medium High', root_causes: ['PEP'],
  },
  {
    license_no: 'DCC-341556', name: 'Amber Coast Yachts LLC', activity: 'Yacht Sales and Chartering', incorporated: '2015-10-12',
    ownership: 'two', parent_name: 'Amber Marine Holdings', parent_jurisdiction: 'Cyprus', parent_listed: false,
    shareholders: 3, ubos: 2, license_renewed: '2026-10-06', last_edd: '2026-10-29', risk: 'High', root_causes: ['Nominee Shareholder', 'Jurisdiction'],
  },
  {
    license_no: 'DSO-160318', name: 'Silver Reef Consultancy FZCO', activity: 'Management Consultancy', incorporated: '2020-07-30',
    ownership: 'direct', parent_name: null, parent_jurisdiction: null, parent_listed: null,
    shareholders: 1, ubos: 1, license_renewed: '2026-07-22', last_edd: '2026-08-13', risk: 'High', root_causes: ['PEP'],
  },
  {
    license_no: 'DSO-141027', name: 'Silver Palm General Trading FZCO', activity: 'General Trading', incorporated: '2017-04-18',
    ownership: 'two', parent_name: 'Silver Palm Holdings Ltd', parent_jurisdiction: 'Seychelles', parent_listed: false,
    shareholders: 2, ubos: 1, license_renewed: '2026-04-09', last_edd: '2026-09-02', risk: 'High', root_causes: ['Nominee Shareholder', 'Suspicious Activities'],
  },
  {
    license_no: 'DAFZ-226310', name: 'Crescent Gate Shipping FZE', activity: 'Ship Management and Freight', incorporated: '2019-12-03',
    ownership: 'direct', parent_name: null, parent_jurisdiction: null, parent_listed: null,
    shareholders: 1, ubos: 1, license_renewed: '2025-11-27', last_edd: '2026-06-24', risk: 'High', root_causes: ['Industry'],
  },
  {
    license_no: 'DCC-348092', name: 'Marble Arch Bullion LLC', activity: 'Precious Metals and Stones Trading', incorporated: '2014-08-26',
    ownership: 'two', parent_name: 'Marble Arch Metals Ltd', parent_jurisdiction: 'United Kingdom', parent_listed: false,
    shareholders: 4, ubos: 3, license_renewed: '2026-08-19', last_edd: '2026-10-07', risk: 'High', root_causes: ['DNFBP', 'Adverse News'],
  },
  {
    license_no: 'DSO-152764', name: 'Vertex Harbour Consulting FZ-LLC', activity: 'Business Consultancy', incorporated: '2021-06-15',
    ownership: 'three', parent_name: 'Vertex Harbour Group SA', parent_jurisdiction: 'Panama', parent_listed: false,
    shareholders: 3, ubos: 0, license_renewed: '2026-06-10', last_edd: '2026-07-28', risk: 'High', root_causes: ['Entity', 'Jurisdiction'],
  },
  {
    license_no: 'DAFZ-231885', name: 'Red Cedar Aviation Parts FZCO', activity: 'Aircraft Spare Parts Trading', incorporated: '2018-01-29',
    ownership: 'direct', parent_name: null, parent_jurisdiction: null, parent_listed: null,
    shareholders: 2, ubos: 2, license_renewed: '2026-01-21', last_edd: '2026-05-30', risk: 'High', root_causes: ['Suspicious Activities', 'Industry'],
  },
  {
    license_no: 'DCC-355410', name: 'Opal Coast Foodstuff Trading LLC', activity: 'Food and Beverage Trading', incorporated: '2023-03-08',
    ownership: 'direct', parent_name: null, parent_jurisdiction: null, parent_listed: null,
    shareholders: 1, ubos: 1, license_renewed: '2026-03-02', last_edd: '2026-03-25', risk: 'High', root_causes: ['Initiation'],
  },
];
