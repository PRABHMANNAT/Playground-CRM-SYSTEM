import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { CalendarDays, Check, ChevronDown, Columns3, Download, FolderOpen, Layers3, RefreshCw, Search, Table2, Undo2, Upload, UsersRound, X } from 'lucide-react';
import { FounderAvatar } from '../../components/ui/FounderAvatar';
import { useLocalProfiles } from '../accounts/localAccounts';
import { OWNERS, RELATIONSHIP_STATUSES, TASK_CATEGORIES, TASK_STATUSES, WORK_TYPES } from '../../../../../shared/workspace';
import './pipeline-toolbar.css';

type Option = { value: string; label: string; person?: string };
type FilterKind = 'founder' | 'status' | 'deadline' | 'category' | 'workType';
function FilterIcon({ kind, option }: { kind: FilterKind; option: Option }) {
  if (option.person) return <FounderAvatar person={option.person} size={22} decorative />;
  if (kind === 'founder') return <UsersRound size={16} aria-hidden="true" />;
  if (kind === 'status') return <span className="pg-pipeline-status-dot" data-status={option.value} aria-hidden="true" />;
  if (kind === 'category') return <FolderOpen size={16} aria-hidden="true" />;
  if (kind === 'workType') return <Layers3 size={16} aria-hidden="true" />;
  return <CalendarDays size={16} aria-hidden="true" />;
}

function RecordFilter({ kind, label, value, options, onChange, disabled = false }: { kind: FilterKind; label: string; value: string; options: Option[]; onChange: (value: string) => void; disabled?: boolean }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value) ?? options[0];
  function close() { popup.current?.hidePopover(); trigger.current?.focus({ preventScroll: true }); }
  function show() {
    const button = trigger.current;
    const panel = popup.current;
    if (!button || !panel || disabled) return;
    const bounds = button.getBoundingClientRect();
    const edge = 12;
    const gap = 7;
    const width = Math.min(Math.max(bounds.width, kind === 'status' ? 244 : 216), window.innerWidth - 2 * edge);
    const above = Math.max(0, bounds.top - gap - edge);
    const below = Math.max(0, window.innerHeight - bounds.bottom - gap - edge);
    const fitsBelow = options.length * 42 + 14 <= below || below >= above;
    panel.style.width = `${width}px`;
    panel.style.left = `${Math.max(edge, Math.min(bounds.left, window.innerWidth - width - edge))}px`;
    panel.style.maxHeight = `${fitsBelow ? below : above}px`;
    panel.style.top = fitsBelow ? `${bounds.bottom + gap}px` : 'auto';
    panel.style.bottom = fitsBelow ? 'auto' : `${window.innerHeight - bounds.top + gap}px`;
    panel.showPopover();
    panel.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  }
  useEffect(() => {
    const panel = popup.current;
    const toggled = () => setOpen(Boolean(panel?.matches(':popover-open')));
    panel?.addEventListener('toggle', toggled);
    return () => panel?.removeEventListener('toggle', toggled);
  }, []);
  useEffect(() => {
    if (!open) return;
    const panel = popup.current;
    const hide = () => { if (panel?.matches(':popover-open')) panel.hidePopover(); };
    const scrolled = (event: Event) => { if (!(event.target instanceof Node) || !panel?.contains(event.target)) hide(); };
    window.addEventListener('resize', hide);
    window.addEventListener('scroll', scrolled, true);
    return () => { window.removeEventListener('resize', hide); window.removeEventListener('scroll', scrolled, true); };
  }, [open]);
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (event.key === 'Tab') { close(); return; }
    const items = [...(popup.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'ArrowDown' ? (current + 1) % items.length : event.key === 'ArrowUp' ? (current - 1 + items.length) % items.length : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : -1;
    if (next >= 0) { event.preventDefault(); items[next]?.focus(); }
  }
  return <div className="pg-pipeline-filter">
    <button
      ref={trigger} type="button" className={`pg-pipeline-filter-trigger ${value ? 'is-filtered' : ''}`}
      aria-label={`${label}: ${selected.label}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={id}
      disabled={disabled} {...{ popovertarget: id }}
      onClick={(event) => { event.preventDefault(); if (popup.current?.matches(':popover-open')) close(); else show(); }}
      onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); show(); } }}
    >
      <FilterIcon kind={kind} option={selected} /><span>{selected.label}</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    <div ref={popup} id={id} {...{ popover: 'auto' }} className="pg-pipeline-filter-menu" role="listbox" aria-label={label} onKeyDown={key}>{options.map((option) => <button key={option.value} type="button" role="option" tabIndex={-1} aria-selected={selected.value === option.value} onClick={() => { onChange(option.value); close(); }}><FilterIcon kind={kind} option={option} /><span>{option.label}</span>{selected.value === option.value && <Check size={15} aria-hidden="true" />}</button>)}</div>
  </div>;
}

type Props = {
  view: 'sheet' | 'board'; onView: (view: 'sheet' | 'board') => void;
  owner: string; onOwner: (value: string) => void; status: string; onStatus: (value: string) => void;
  deadline: string; onDeadline: (value: string) => void; query: string; onQuery: (value: string) => void;
  hasFilters: boolean; onReset: () => void; canUndo: boolean; editable: boolean; busy: boolean; loading: boolean;
  onUndo: () => void; onImport: () => void; onExport: () => void; onRefresh: () => void;
  taskFilters?: {
    category: string; onCategory: (value: string) => void;
    workType: string; onWorkType: (value: string) => void;
    founderDisabled: boolean;
  };
};
function filterOptions(defaultLabel: string, values: readonly string[]): Option[] {
  return [{ value: '', label: defaultLabel }, ...values.map((value) => ({ value, label: value }))];
}

export function RecordsToolbar(props: Props) {
  const tasks = props.taskFilters;
  const title = tasks ? 'Tasks' : 'Pipeline';
  const profiles = useLocalProfiles((state) => state.profiles);
  const founderOptions: Option[] = [{ value: '', label: 'Everyone' }, ...OWNERS.map((owner) => ({ value: owner, person: owner, label: profiles.find((profile) => profile.id === owner)?.displayName ?? (owner === 'adhiraj' ? 'Adi' : owner[0].toUpperCase() + owner.slice(1)) }))];
  const actions = [
    { label: 'Undo last saved batch', Icon: Undo2, disabled: !props.canUndo || props.busy, action: props.onUndo },
    { label: 'Import CSV', Icon: Upload, disabled: !props.editable || props.busy, action: props.onImport },
    { label: 'Export CSV', Icon: Download, disabled: false, action: props.onExport },
    { label: 'Refresh records', Icon: RefreshCw, disabled: props.busy || props.loading, action: props.onRefresh },
  ];
  return <section className={`pg-pipeline-tools${tasks ? ' pg-task-tools' : ''}`} aria-label={`${title} controls`}>
    <div className="pg-pipeline-tools-primary">
      <div className="pg-pipeline-view-switch" role="group" aria-label="Record view">{([{ value: 'sheet', label: 'Table', Icon: Table2 }, { value: 'board', label: 'Board', Icon: Columns3 }] as const).map(({ value, label, Icon }) => <button key={value} type="button" aria-label={`${label} view`} aria-pressed={props.view === value} onClick={() => props.onView(value)}><Icon size={15} aria-hidden="true" /><span>{label}</span></button>)}</div>
      <div className="pg-pipeline-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label={`Search ${title.toLowerCase()}`} placeholder={tasks ? 'Search tasks' : 'Search relationships'} value={props.query} onChange={(event) => props.onQuery(event.target.value)} />{props.query && <button type="button" aria-label="Clear search" onClick={() => props.onQuery('')}><X size={14} /></button>}</div>
      <div className="pg-pipeline-tool-actions" role="group" aria-label="Record actions">{actions.map(({ label, Icon, disabled, action }) => <button key={label} type="button" aria-label={label} title={label} disabled={disabled} onClick={action}><Icon size={16} className={label === 'Refresh records' && props.loading ? 'pg-pipeline-refreshing' : undefined} aria-hidden="true" /></button>)}</div>
    </div>
    <div className="pg-pipeline-tools-filters" role="group" aria-label={`${title} filters`}>
      <RecordFilter kind="founder" label="Filter by founder" value={props.owner} options={founderOptions} onChange={props.onOwner} disabled={tasks?.founderDisabled} />
      {tasks && <>
        <RecordFilter kind="category" label="Filter by category" value={tasks.category} options={filterOptions('All categories', TASK_CATEGORIES)} onChange={tasks.onCategory} />
        <RecordFilter kind="workType" label="Filter by work type" value={tasks.workType} options={filterOptions('All work types', WORK_TYPES)} onChange={tasks.onWorkType} />
      </>}
      <RecordFilter kind="status" label="Filter by status" value={props.status} options={filterOptions('All statuses', tasks ? TASK_STATUSES : RELATIONSHIP_STATUSES)} onChange={props.onStatus} />
      <RecordFilter kind="deadline" label={tasks ? 'Filter by deadline' : 'Filter by follow-up'} value={props.deadline} options={[{ value: '', label: tasks ? 'Deadlines' : 'Follow-ups' }, { value: 'overdue', label: 'Overdue' }, { value: 'today', label: 'Today' }, { value: 'week', label: 'Next 7 days' }]} onChange={props.onDeadline} />
      {!tasks && props.hasFilters && <button type="button" className="pg-pipeline-reset" onClick={props.onReset}><X size={13} aria-hidden="true" />Reset filters</button>}
    </div>
  </section>;
}
