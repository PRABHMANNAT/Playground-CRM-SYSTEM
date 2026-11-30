import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Flag, Globe2, Layers3 } from 'lucide-react';
import { addDays, dateParts, startOfWeek } from '../../../../../shared/calendar';

function useTaskPopover(height: number, width?: number) {
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  function close(focus = true) { popup.current?.hidePopover(); if (focus) trigger.current?.focus(); }
  function show() {
    const button = trigger.current; const panel = popup.current; if (!button || !panel) return;
    const rect = button.getBoundingClientRect();
    const panelWidth = Math.min(width ?? rect.width, window.innerWidth - 24);
    const panelHeight = Math.min(height, window.innerHeight - 24);
    Object.assign(panel.style, { width: `${panelWidth}px`, maxHeight: `${panelHeight}px`, left: `${Math.max(12, Math.min(rect.left, window.innerWidth - panelWidth - 12))}px`, top: `${Math.max(12, Math.min(rect.bottom + 8 + panelHeight <= window.innerHeight - 12 ? rect.bottom + 8 : rect.top - panelHeight - 8, window.innerHeight - panelHeight - 12))}px` });
    panel.showPopover();
    panel.querySelector<HTMLButtonElement>('[data-current="true"]')?.focus();
  }
  useEffect(() => {
    const panel = popup.current;
    const toggle = () => setOpen(Boolean(panel?.matches(':popover-open')));
    const hide = () => { if (panel?.matches(':popover-open')) panel.hidePopover(); };
    const scrolled = (event: Event) => { if (!(event.target instanceof Node) || !panel?.contains(event.target)) hide(); };
    panel?.addEventListener('toggle', toggle); window.addEventListener('scroll', scrolled, true); window.addEventListener('resize', hide);
    return () => { window.removeEventListener('scroll', scrolled, true); panel?.removeEventListener('toggle', toggle); window.removeEventListener('resize', hide); };
  }, []);
  return { trigger, popup, open, show, close };
}

export function TaskSelect({ label, value, options, onChange, variant, formatOption = (option) => option }: { label: string; value: string; options: readonly string[]; onChange: (value: string) => void; variant: 'priority' | 'category' | 'timezone'; formatOption?: (value: string) => string }) {
  const id = useId(); const { trigger, popup, open, show, close } = useTaskPopover(Math.min(300, options.length * 42 + 12));
  const Icon = variant === 'priority' ? Flag : variant === 'timezone' ? Globe2 : Layers3;
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
    const buttons = [...(popup.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const index = event.key === 'ArrowDown' ? (current + 1) % buttons.length : event.key === 'ArrowUp' ? (current - 1 + buttons.length) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
    if (index >= 0) { event.preventDefault(); buttons[index]?.focus(); }
  }
  return <div className="pg-task-form-control"><span id={`${id}-label`} className="pg-task-field-label">{label}</span><button type="button" ref={trigger} className="pg-task-picker-trigger" aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-options`} onClick={() => open ? close() : show()} onKeyDown={(event) => { if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); show(); } }}><Icon size={16} data-priority={variant === 'priority' ? value : undefined} /><span id={`${id}-value`}>{formatOption(value)}</span><ChevronDown size={15} /></button><div ref={popup} id={`${id}-options`} {...{ popover: 'auto' }} role="listbox" aria-labelledby={`${id}-label`} className="pg-task-popover pg-task-options" onKeyDown={key}>{options.map((option) => <button key={option} type="button" role="option" aria-selected={option === value} data-current={option === value} data-priority={variant === 'priority' ? option : undefined} tabIndex={-1} onClick={() => { onChange(option); close(); }}><Icon size={15} /><span>{formatOption(option)}</span>{option === value && <Check size={15} />}</button>)}</div></div>;
}

function shiftMonth(date: string, amount: number) {
  const year = Number(date.slice(0, 4)); const month = Number(date.slice(5, 7)) - 1;
  const end = new Date(Date.UTC(year, month + amount + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month + amount, Math.min(Number(date.slice(8)), end))).toISOString().slice(0, 10);
}
const monthName = (date: string) => new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00Z`));
const fullDate = (date: string) => new Intl.DateTimeFormat('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00Z`));

export function TaskDatePicker({ value, timezone, onChange, label = 'Due date', clearable = true, monthLabel = false }: { value: string; timezone: string; onChange: (date: string) => void; label?: string; clearable?: boolean; monthLabel?: boolean }) {
  const id = useId(); const today = dateParts(new Date(), timezone).date;
  const [focused, setFocused] = useState(value || today);
  const [month, setMonth] = useState((value || today).slice(0, 7));
  const { trigger, popup, open, show, close } = useTaskPopover(356, 296);
  const first = startOfWeek(`${month}-01`); const dates = Array.from({ length: 42 }, (_, index) => addDays(first, index));
  const tabDate = dates.includes(focused) ? focused : `${month}-01`;
  useEffect(() => { if (open) popup.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus(); }, [focused, open]);
  function key(event: KeyboardEvent<HTMLButtonElement>, date: string) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next = delta[event.key] ? addDays(date, delta[event.key]) : event.key === 'PageUp' ? shiftMonth(date, -1) : event.key === 'PageDown' ? shiftMonth(date, 1) : '';
    if (event.key === 'Home') next = startOfWeek(date);
    if (event.key === 'End') next = addDays(startOfWeek(date), 6);
    if (next) { event.preventDefault(); setFocused(next); setMonth(next.slice(0, 7)); }
  }
  function choose(date: string) { onChange(date); close(); }
  return <div className="pg-task-form-control"><span id={`${id}-label`} className="pg-task-field-label">{label}</span><button type="button" ref={trigger} className={`pg-task-picker-trigger ${!value ? 'is-placeholder' : ''}`} aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="dialog" aria-expanded={open} aria-controls={`${id}-calendar`} onClick={() => { if (open) close(); else { setFocused(value || today); setMonth((value || today).slice(0, 7)); show(); } }}><CalendarDays size={17} /><span id={`${id}-value`}>{value ? monthLabel ? monthName(value) : new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00Z`)) : 'Set a date'}</span><ChevronDown size={15} /></button><div ref={popup} id={`${id}-calendar`} {...{ popover: 'auto' }} role="dialog" aria-label={label === 'Due date' ? 'Choose due date' : label} className="pg-task-popover pg-task-calendar" onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); } }}><div className="pg-task-calendar-heading"><strong aria-live="polite">{monthName(`${month}-01`)}</strong><button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(`${month}-01`, -1).slice(0, 7))}><ChevronLeft size={16} /></button><button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonth(`${month}-01`, 1).slice(0, 7))}><ChevronRight size={16} /></button></div><div className="pg-task-calendar-week" aria-hidden="true">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <span key={index}>{day}</span>)}</div><div className="pg-task-calendar-days" role="group" aria-label={monthName(`${month}-01`)}>{dates.map((date) => <button key={date} type="button" data-date={date} data-current={date === focused} tabIndex={date === tabDate ? 0 : -1} aria-label={fullDate(date)} aria-pressed={date === value} aria-current={date === today ? 'date' : undefined} className={date.slice(0, 7) !== month ? 'is-outside' : ''} onKeyDown={(event) => key(event, date)} onClick={() => choose(date)}>{Number(date.slice(8))}</button>)}</div><div className="pg-task-calendar-shortcuts"><button type="button" onClick={() => choose(today)}>Today</button><button type="button" onClick={() => choose(addDays(today, 1))}>Tomorrow</button>{clearable && <button type="button" onClick={() => choose('')}>Clear</button>}</div></div></div>;
}
