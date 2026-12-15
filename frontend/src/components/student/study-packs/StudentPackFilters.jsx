'use client';

import { Search } from 'lucide-react';
import GlideSelect from '@/components/admin/study-packs/GlideSelect';
import '@/components/admin/study-packs/PackFilters.css';
import adminStyles from '@/components/admin/study-packs/study-packs.module.css';

// Same look as the admin / teacher filter dropdown.
const GLIDE_STYLE = {
  showTags: false,
  accentColor: '#f5f5f5',
  surfaceColor: '#3940A0',
  highlightColor: '#5159C9',
  textColor: '#f5f5f5',
  size: 'lg',
  radius: 10,
  menuWidth: 220,
  placement: 'bottom',
  align: 'right',
  popDuration: 180,
  glideDuration: 220,
  rememberPosition: true,
  className: 'pack-filter',
};

const TABS = [
  { key: 'browse', label: 'Browse' },
  { key: 'mine', label: 'My packs' },
];

// Browse = every pack on sale; My packs = the ones this student has bought. `subjects` are the subjects that
// have at least one pack, so the dropdown never offers an empty choice.
export default function StudentPackFilters({ tab, onTabChange, counts, search, onSearchChange, subject, onSubjectChange, subjects }) {
  const choices = [{ value: '', label: 'All subjects' }, ...subjects.map((name) => ({ value: name, label: name }))];
  return (
    <div className={adminStyles.toolbar}>
      <div className={adminStyles.tabs} role="tablist" aria-label="Study packs">
        {TABS.map((item) => {
          const active = item.key === tab;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? `${adminStyles.tab} ${adminStyles.tabActive}` : adminStyles.tab}
              onClick={() => onTabChange(item.key)}
            >
              {item.label}
              <span className={adminStyles.tabCount}>{counts[item.key]}</span>
            </button>
          );
        })}
      </div>

      <div className={adminStyles.toolbarRight}>
        <div className={adminStyles.searchBox}>
          <Search size={18} aria-hidden="true" style={{ color: '#5b6178', flexShrink: 0 }} />
          <input
            className={adminStyles.searchInput}
            type="search"
            placeholder="Search packs or teachers"
            aria-label="Search packs or teachers"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <GlideSelect ariaLabel="Filter by subject" options={choices} value={subject} onChange={onSubjectChange} {...GLIDE_STYLE} />
      </div>
    </div>
  );
}
