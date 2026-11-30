import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { CalendarDays, Check, ChevronDown, Columns3, Download, RefreshCw, Search, Table2, Undo2, Upload, UsersRound, X } from 'lucide-react';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import { useLocalProfiles } from '../accounts/localAccounts';
import { OWNERS, RELATIONSHIP_STATUSES } from '../../../../../shared/workspace';
import './pipeline-toolbar.css';

type Option = { value: string; label: string; person?: string };
type FilterKind = 'founder' | 'status' | 'followup';
function FilterIcon({ kind, option }: { kind: FilterKind; option: Option }) {
  if (option.person) return <FounderAvatar person={option.person} size={22} decorative />;
  if (kind === 'founder') return <UsersRound size={16} aria-hidden="true" />;
  if (kind === 'status') return <span className="pg-pipeline-status-dot" data-status={option.value} aria-hidden="true" />;
  return <CalendarDays size={16} aria-hidden="true" />;
}

function PipelineFilter({ kind, label, value, options, onChange }: { kind: FilterKind; label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value) ?? options[0];
  function close(focus = true) { popup.current?.hidePopover(); if (focus) trigger.current?.focus(); }
  function show() {
    const button = trigger.current; const panel = popup.current; if (!button || !panel) return;
    const bounds = button.getBoundingClientRect();
    const width = Math.min(kind === 'status' ? 244 : 216, window.innerWidth - 24);
    const height = Math.min(options.length * 43 + 16, window.innerHeight - 24);
    Object.assign(panel.style, { width: `${width}px`, maxHeight: `${height}px`, left: `${Math.max(12, Math.min(bounds.left, window.innerWidth - width - 12))}px`, top: `${Math.max(12, bounds.bottom + height + 8 < window.innerHeight - 12 ? bounds.bottom + 8 : bounds.top - height - 8)}px` });
    panel.showPopover(); panel.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  }
  useEffect(() => {
    const panel = popup.current;
    const toggled = () => setOpen(Boolean(panel?.matches(':popover-open')));
    const hide = () => { if (panel?.matches(':popover-open')) panel.hidePopover(); };
    const scrolled = (event: Event) => { if (!(event.target instanceof Node) || !panel?.contains(event.target)) hide(); };
    panel?.addEventListener('toggle', toggled); window.addEventListener('resize', hide); window.addEventListener('scroll', scrolled, true);
    return () => { panel?.removeEventListener('toggle', toggled); window.removeEventListener('resize', hide); window.removeEventListener('scroll', scrolled, true); };
  }, []);
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (event.key === 'Tab') { close(false); return; }
    const items = [...(popup.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'ArrowDown' ? (current + 1) % items.length : event.key === 'ArrowUp' ? (current - 1 + items.length) % items.length : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : -1;
    if (next >= 0) { event.preventDefault(); items[next]?.focus(); }
  }
  return <div className="pg-pipeline-filter">
    <button ref={trigger} type="button" className={`pg-pipeline-filter-trigger ${value ? 'is-filtered' : ''}`} aria-label={`${label}: ${selected.label}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} onClick={() => open ? close() : show()} onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); show(); } }}>
      <FilterIcon kind={kind} option={selected} /><span>{selected.label}</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    <div ref={popup} id={id} {...{ popover: 'auto' }} className="pg-pipeline-filter-menu" role="listbox" aria-label={label} onKeyDown={key}>{options.map((option) => <button key={option.value} type="button" role="option" tabIndex={-1} aria-selected={value === option.value} onClick={() => { onChange(option.value); close(); }}><FilterIcon kind={kind} option={option} /><span>{option.label}</span>{value === option.value && <Check size={15} aria-hidden="true" />}</button>)}</div>
  </div>;
}

type Props = {
  view: 'sheet' | 'board'; onView: (view: 'sheet' | 'board') => void;
  owner: string; onOwner: (value: string) => void; status: string; onStatus: (value: string) => void;
  deadline: string; onDeadline: (value: string) => void; query: string; onQuery: (value: string) => void;
  hasFilters: boolean; onReset: () => void; canUndo: boolean; editable: boolean; busy: boolean; loading: boolean;
  onUndo: () => void; onImport: () => void; onExport: () => void; onRefresh: () => void;
};
export function PipelineToolbar(props: Props) {
  const profiles = useLocalProfiles((state) => state.profiles);
  const founderOptions: Option[] = [{ value: '', label: 'Everyone' }, ...OWNERS.map((owner) => ({ value: owner, person: owner, label: profiles.find((profile) => profile.id === owner)?.displayName ?? (owner === 'adhiraj' ? 'Adi' : owner[0].toUpperCase() + owner.slice(1)) }))];
  const actions = [
    { label: 'Undo last saved batch', Icon: Undo2, disabled: !props.canUndo || props.busy, action: props.onUndo },
    { label: 'Import CSV', Icon: Upload, disabled: !props.editable || props.busy, action: props.onImport },
    { label: 'Export CSV', Icon: Download, disabled: false, action: props.onExport },
    { label: 'Refresh records', Icon: RefreshCw, disabled: props.busy || props.loading, action: props.onRefresh },
  ];
  return <section className="pg-pipeline-tools" aria-label="Pipeline controls">
    <div className="pg-pipeline-tools-primary">
      <div className="pg-pipeline-view-switch" role="group" aria-label="Record view">{([{ value: 'sheet', label: 'Table', Icon: Table2 }, { value: 'board', label: 'Board', Icon: Columns3 }] as const).map(({ value, label, Icon }) => <button key={value} type="button" aria-label={`${label} view`} aria-pressed={props.view === value} onClick={() => props.onView(value)}><Icon size={15} aria-hidden="true" /><span>{label}</span></button>)}</div>
      <div className="pg-pipeline-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Search pipeline" placeholder="Search relationships" value={props.query} onChange={(event) => props.onQuery(event.target.value)} />{props.query && <button type="button" aria-label="Clear search" onClick={() => props.onQuery('')}><X size={14} /></button>}</div>
      <div className="pg-pipeline-tool-actions" role="group" aria-label="Record actions">{actions.map(({ label, Icon, disabled, action }) => <button key={label} type="button" aria-label={label} title={label} disabled={disabled} onClick={action}><Icon size={16} className={label === 'Refresh records' && props.loading ? 'pg-pipeline-refreshing' : undefined} aria-hidden="true" /></button>)}</div>
    </div>
    <div className="pg-pipeline-tools-filters" role="group" aria-label="Pipeline filters">
      <PipelineFilter kind="founder" label="Filter by founder" value={props.owner} options={founderOptions} onChange={props.onOwner} />
      <PipelineFilter kind="status" label="Filter by status" value={props.status} options={[{ value: '', label: 'All statuses' }, ...RELATIONSHIP_STATUSES.map((status) => ({ value: status, label: status }))]} onChange={props.onStatus} />
      <PipelineFilter kind="followup" label="Filter by follow-up" value={props.deadline} options={[{ value: '', label: 'Follow-ups' }, { value: 'overdue', label: 'Overdue' }, { value: 'today', label: 'Today' }, { value: 'week', label: 'Next 7 days' }]} onChange={props.onDeadline} />
      {props.hasFilters && <button type="button" className="pg-pipeline-reset" onClick={props.onReset}><X size={13} aria-hidden="true" />Reset filters</button>}
    </div>
  </section>;
}
