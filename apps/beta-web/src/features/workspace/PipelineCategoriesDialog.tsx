import { useEffect, useRef, useState, type FormEvent } from "react";
import { Archive, Plus, RotateCcw, X } from "lucide-react";
import type { PipelineCategory, PipelineChange } from "../../../../../shared/pipeline";

function CategoryRow({ category, busy, change }: {
  category: PipelineCategory;
  busy: boolean;
  change: (change: PipelineChange) => Promise<boolean>;
}) {
  const [name, setName] = useState(category.label);
  return <form className="pg-pipeline-category-editor-row" onSubmit={(event) => {
    event.preventDefault();
    void change({ action: "renameCategory", key: category.key, label: name });
  }}>
    <input aria-label={`Name for ${category.label}`} value={name} maxLength={45} onChange={(event) => setName(event.target.value)} required disabled={busy} />
    <button className="workspace-button" type="submit" disabled={busy || !name.trim() || name.trim() === category.label}>Rename</button>
    <button className="workspace-button" type="button" disabled={busy} onClick={() => void change({ action: category.archived ? "restoreCategory" : "archiveCategory", key: category.key })} aria-label={`${category.archived ? "Restore" : "Archive"} ${category.label}`}>
      {category.archived ? <RotateCcw size={15} /> : <Archive size={15} />}
      <span>{category.archived ? "Restore" : "Archive"}</span>
    </button>
  </form>;
}

export function PipelineCategoriesDialog({ categories, busy, onChange, onClose }: {
  categories: PipelineCategory[];
  busy: boolean;
  onChange: (change: PipelineChange) => Promise<unknown>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function change(update: PipelineChange) {
    setError("");
    try { await onChange(update); return true; }
    catch (failure) { setError((failure as Error).message); return false; }
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    if (await change({ action: "addCategory", label })) setLabel("");
  }

  return <dialog ref={dialog} className="workspace-dialog pg-pipeline-dialog" aria-labelledby="pipeline-categories-title" onCancel={(event) => {
    event.preventDefault();
    if (!busy) onClose();
  }}>
    <header><h2 id="pipeline-categories-title">Manage categories</h2><button type="button" aria-label="Close category editor" onClick={onClose} disabled={busy}><X size={18} /></button></header>
    <p>Archived categories disappear from the tabs. Their relationships stay in All.</p>
    <form className="pg-pipeline-add-category" onSubmit={add}>
      <input aria-label="New category name" value={label} maxLength={45} placeholder="New category name" onChange={(event) => setLabel(event.target.value)} required disabled={busy} />
      <button className="workspace-button workspace-primary" disabled={busy || !label.trim()}><Plus size={15} /> Add category</button>
    </form>
    <div className="pg-pipeline-category-editor">
      {categories.map((category) => <CategoryRow key={`${category.key}:${category.label}`} category={category} busy={busy} change={change} />)}
    </div>
    {error && <p role="alert" className="hq-error">{error}</p>}
    <footer><button className="workspace-button" disabled={busy} onClick={onClose}>Done</button></footer>
  </dialog>;
}
