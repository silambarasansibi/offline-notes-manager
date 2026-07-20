import { Injectable } from '@angular/core';
import { openDB, IDBPDatabase, DBSchema } from 'idb';
import { Note, CreateNoteDto, UpdateNoteDto } from '../models/note.model';

/** IDB typed schema for compile-time safety */
interface NotesDBSchema extends DBSchema {
  notes: {
    key: number;
    value: Note;
    indexes: {
      'by-title': string;
      'by-updatedAt': Date;
      'by-createdAt': Date;
    };
  };
}

const DB_NAME = 'OfflineNotesDB';
const DB_VERSION = 1;
const STORE_NAME = 'notes';

/**
 * IndexedDbService — low-level IDB operations only.
 * Business logic lives in NotesService.
 */
@Injectable({ providedIn: 'root' })
export class IndexedDbService {
  private db!: IDBPDatabase<NotesDBSchema>;

  /** Opens (or creates) the IndexedDB database with required indexes */
  async initDatabase(): Promise<void> {
    this.db = await openDB<NotesDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, {
            keyPath: 'id',
            autoIncrement: true,
          });
          store.createIndex('by-title',     'title',     { unique: false });
          store.createIndex('by-updatedAt', 'updatedAt', { unique: false });
          store.createIndex('by-createdAt', 'createdAt', { unique: false });
        }
      },
    });
  }

  /** Inserts a new note and returns the complete Note with auto-assigned id */
  async addNote(dto: CreateNoteDto): Promise<Note> {
    const id = await this.db.add(STORE_NAME, dto as Note);
    return { ...dto, id } as Note;
  }

  /** Replaces an existing note's data in the store */
  async updateNote(note: Note): Promise<Note> {
    await this.db.put(STORE_NAME, note);
    return note;
  }

  /** Hard-deletes a note by its primary key */
  async deleteNote(id: number): Promise<void> {
    await this.db.delete(STORE_NAME, id);
  }

  /** Retrieves all notes from the store (unsorted — sorting happens in NotesService) */
  async getAllNotes(): Promise<Note[]> {
    return this.db.getAll(STORE_NAME);
  }

  /** Retrieves a single note by id; returns undefined if not found */
  async getNoteById(id: number): Promise<Note | undefined> {
    return this.db.get(STORE_NAME, id);
  }

  /**
   * Full-text search across title, content, and tags.
   * Performed in-memory after a full store scan for simplicity
   * (IndexedDB doesn't support full-text indexes natively).
   */
  async searchNotes(query: string): Promise<Note[]> {
    const all = await this.getAllNotes();
    const q = query.trim().toLowerCase();
    if (!q) return all;

    return all.filter(note =>
      note.title.toLowerCase().includes(q) ||
      note.content.toLowerCase().includes(q) ||
      note.tags.some(tag => tag.toLowerCase().includes(q))
    );
  }
}
