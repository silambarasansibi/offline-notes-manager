import { Injectable, signal, computed } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { IndexedDbService } from './indexeddb.service';
import { Note, CreateNoteDto, SortOption } from '../models/note.model';

/**
 * NotesService — business logic layer.
 * Exposes Angular signals for reactive UI updates.
 * Delegates all DB operations to IndexedDbService.
 */
@Injectable({ providedIn: 'root' })
export class NotesService {
  // ── State signals ──────────────────────────────────────────────────────────
  readonly notes          = signal<Note[]>([]);
  readonly selectedNote   = signal<Note | null>(null);
  readonly searchQuery    = signal<string>('');
  readonly sortOption     = signal<SortOption>('createdDesc');
  readonly isLoading      = signal<boolean>(false);
  readonly autoSaveStatus = signal<'idle' | 'saving' | 'saved'>('idle');
  readonly isDarkMode     = signal<boolean>(false);

  /** Derived: filtered + sorted notes for the sidebar */
  readonly filteredNotes = computed(() => {
    const q     = this.searchQuery().trim().toLowerCase();
    const sort  = this.sortOption();
    let   list  = [...this.notes()];

    if (q) {
      list = list.filter(n =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some(t => t.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => {
      switch (sort) {
        case 'createdAsc':  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'createdDesc': return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'updatedDesc': return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        default:            return 0;
      }
    });
  });

  // Auto-save pipeline — emits when editor content changes
  private readonly autoSave$ = new Subject<Note>();

  constructor(private readonly idb: IndexedDbService) {
    this.setupAutoSave();
  }

  // ── Initialization ─────────────────────────────────────────────────────────

  /** Must be called once at startup to open the DB and load all notes */
  async init(): Promise<void> {
    this.isLoading.set(true);
    try {
      await this.idb.initDatabase();
      await this.loadAllNotes();
    } finally {
      this.isLoading.set(false);
    }
  }

  // ── CRUD ───────────────────────────────────────────────────────────────────

  async createNote(): Promise<Note> {
    const dto: CreateNoteDto = {
      title:     'Untitled Note',
      content:   '',
      tags:      [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const note = await this.idb.addNote(dto);
    this.notes.update(ns => [note, ...ns]);
    this.selectedNote.set(note);
    return note;
  }

  async saveNote(note: Note): Promise<void> {
    const updated = { ...note, updatedAt: new Date() };
    await this.idb.updateNote(updated);
    this.notes.update(ns => ns.map(n => (n.id === updated.id ? updated : n)));
    this.selectedNote.set(updated);
  }

  async deleteNote(id: number): Promise<void> {
    await this.idb.deleteNote(id);
    this.notes.update(ns => ns.filter(n => n.id !== id));
    if (this.selectedNote()?.id === id) {
      this.selectedNote.set(null);
    }
  }

  selectNote(note: Note | null): void {
    if (note === null) {
      this.selectedNote.set(null);
    } else {
      this.selectedNote.set({ ...note });
    }
  }

  // ── Auto-save ──────────────────────────────────────────────────────────────

  /** Triggers the debounced auto-save pipeline */
  triggerAutoSave(note: Note): void {
    this.autoSaveStatus.set('saving');
    this.autoSave$.next(note);
  }

  private setupAutoSave(): void {
    this.autoSave$
      .pipe(debounceTime(1000))
      .subscribe(async note => {
        await this.saveNote(note);
        this.autoSaveStatus.set('saved');
        // Reset to idle after 2s
        setTimeout(() => this.autoSaveStatus.set('idle'), 2000);
      });
  }

  // ── Search / Sort ──────────────────────────────────────────────────────────

  updateSearch(query: string): void {
    this.searchQuery.set(query);
  }

  updateSort(sort: SortOption): void {
    this.sortOption.set(sort);
  }

  // ── Dark Mode ──────────────────────────────────────────────────────────────

  toggleDarkMode(): void {
    this.isDarkMode.update(v => !v);
  }

  // ── Export ─────────────────────────────────────────────────────────────────

  exportToJson(): void {
    const data    = JSON.stringify(this.notes(), null, 2);
    const blob    = new Blob([data], { type: 'application/json' });
    const url     = URL.createObjectURL(blob);
    const anchor  = document.createElement('a');
    anchor.href   = url;
    anchor.download = 'notes-backup.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private async loadAllNotes(): Promise<void> {
    const notes = await this.idb.getAllNotes();
    this.notes.set(notes);
  }
}
