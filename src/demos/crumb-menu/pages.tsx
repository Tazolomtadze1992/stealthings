/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react'

/** A page in the tree. `info` is shown for a page with nothing inside. */
export type Page = { id: string; name: string; color: string; icon: ReactNode; inside?: string[]; info?: [string, string, string] }

const sheet = <><path d="M3.5 2h6l3 3v9h-9z" /><path d="M6 8h4M6 11h4" /></>
const ball = <><circle cx="8" cy="8" r="6" /><path d="M2 8h12M8 2c-4 4-4 8 0 12M8 2c4 4 4 8 0 12" /></>
const book = <><path d="M1.8 3h4.7L8 4.2 9.5 3h4.7v9.8H9.5L8 13.8l-1.5-1H1.8z" /><path d="M8 4.2v9.6" /></>
const picture = <><rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.6" /><path d="m2 11 3.6-3.6 3 3 1.8-1.8 3.4 3.2" /><circle cx="10.8" cy="5.9" r="0.6" /></>
const tag = <><path d="m8.4 2 5.6 5.6L8 13.6 2.4 8 8.4 2z" /><path d="m5 10.8 5.8-5.8" /></>

const list: Page[] = [
  { id: 'home', name: 'Home', color: '#f07a2b', icon: <><path d="M2.4 7 8 2.2 13.6 7v6.6H2.4z" /><path d="M6.2 13.4V9.2h3.6v4.2" /></>, inside: ['studio', 'archive', 'settings'] },
  { id: 'studio', name: 'Studio', color: '#e23d94', icon: <><path d="m8 1.8 6 3.2-6 3.2L2 5z" /><path d="m2 8 6 3.2L14 8M2 11l6 3.2 6-3.2" /></>, inside: ['clients', 'templates', 'brand'] },
  { id: 'archive', name: 'Archive', color: '#3f7ff0', icon: <path d="M1.8 12.8V3.2h4.4l1.4 1.8h6.6v7.8z" />, info: ['Everything older than a year', '312 files', 'Updated in March'] },
  { id: 'settings', name: 'Settings', color: '#2fbf63', icon: <><path d="M5.2 2h5.6l2.8 6-2.8 6H5.2L2.4 8z" /><circle cx="8" cy="8" r="2.2" /></>, info: ['Names, people and access', '6 sections', 'Updated yesterday'] },
  { id: 'clients', name: 'Clients', color: '#e5b81c', icon: <><circle cx="8" cy="5.2" r="3.2" /><path d="M2.6 14 5.4 8.6h5.2L13.4 14" /></>, inside: ['northwind', 'halcyon', 'juniper'] },
  { id: 'templates', name: 'Templates', color: '#1cb5cf', icon: <><rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="5" rx="1" /><rect x="2" y="9" width="5" height="5" rx="1" /><rect x="9" y="9" width="5" height="5" rx="1" /></>, info: ['Ready-made starting points', '18 files', 'Updated last month'] },
  { id: 'brand', name: 'Brand kit', color: '#ef3b45', icon: tag, info: ['Logos, type and colour', '24 files', 'Updated last week'] },
  { id: 'northwind', name: 'Northwind', color: '#f0313f', icon: ball, inside: ['autumn', 'retail', 'lookbook'] },
  { id: 'halcyon', name: 'Halcyon', color: '#2fbf63', icon: ball, info: ['One shoot, still in planning', '3 files', 'Updated today'] },
  { id: 'juniper', name: 'Juniper & Co', color: '#1c9fe0', icon: ball, info: ['Packaging for two products', '41 files', 'Updated last week'] },
  { id: 'autumn', name: 'Autumn issue', color: '#7a4ff0', icon: book, inside: ['cover', 'contents', 'back'] },
  { id: 'retail', name: 'Retail campaign', color: '#2fbf63', icon: picture, info: ['Posters for twelve shops', '58 files', 'Updated on Monday'] },
  { id: 'lookbook', name: 'Lookbook', color: '#f08a1c', icon: book, info: ['Forty pages, two covers', '96 files', 'Updated last week'] },
  { id: 'cover', name: 'Cover art', color: '#2f86f0', icon: picture, info: ['Final picture and two spares', '9 files', 'Updated an hour ago'] },
  { id: 'contents', name: 'Contents', color: '#e23d94', icon: sheet, info: ['Order of the pages', '1 file', 'Updated yesterday'] },
  { id: 'back', name: 'Back page', color: '#f07a2b', icon: sheet, info: ['Thanks and small print', '2 files', 'Updated last week'] },
]
export const pages = Object.fromEntries(list.map((p) => [p.id, p]))
export const parentOf = (id: string) => list.find((p) => p.inside?.includes(id))?.id

export const Icon = ({ page }: { page: Page }) => (
  <svg className="crumb-menu-icon" width="16" height="16" viewBox="0 0 16 16" style={{ stroke: page.color, fill: `${page.color}40` }} aria-hidden>{page.icon}</svg>
)
