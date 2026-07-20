import {
  Component,
  OnDestroy,
  signal,
  effect,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ViewChild,
  TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatBadgeModule } from '@angular/material/badge';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { NotesService } from '../../services/notes.service';
import { Note } from '../../models/note.model';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { Subject } from 'rxjs';


@Component({
  selector: 'app-note-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatChipsModule,
    MatDialogModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatBadgeModule,
    CdkTextareaAutosize,
  ],
  templateUrl: './note-editor.component.html',
  styleUrls: ['./note-editor.component.scss'],
})
export class NoteEditorComponent implements OnDestroy {
  /** Local editable copy of the selected note */
  editTitle   = signal<string>('');
  editContent = signal<string>('');
  editTags    = signal<string>('');

  /** Tracks whether there are unsaved changes beyond auto-save */
  hasUnsavedChanges = signal<boolean>(false);

  private readonly destroy$ = new Subject<void>();
  /** Debounce guard: prevents effect re-triggers from causing infinite loops */
  private _syncingFromService = false;

  private originalTitle = '';
  private originalContent = '';
  private originalTags = '';
  private isNewNote = false;

  constructor(
    public readonly notesService: NotesService,
    private readonly dialog: MatDialog,
    private readonly snackBar: MatSnackBar,
    private readonly cdr: ChangeDetectorRef,
  ) {
    // Sync editor fields whenever selected note changes
    effect(() => {
      const note = this.notesService.selectedNote();
      if (note) {
        this._syncingFromService = true;
        this.editTitle.set(note.title);
        this.editContent.set(note.content);
        const tagsStr = note.tags.join(', ');
        this.editTags.set(tagsStr);

        // Store original values for cancel/revert
        this.originalTitle = note.title;
        this.originalContent = note.content;
        this.originalTags = tagsStr;

        // Note is brand new if it's "Untitled Note", has empty content/tags, and createdAt == updatedAt
        const createdTime = new Date(note.createdAt).getTime();
        const updatedTime = new Date(note.updatedAt).getTime();
        this.isNewNote = (note.title === 'Untitled Note' && !note.content && note.tags.length === 0 && Math.abs(createdTime - updatedTime) < 5000);

        this.hasUnsavedChanges.set(false);
        this._syncingFromService = false;
      }
    });
  }


  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Change Handlers ────────────────────────────────────────────────────────

  onTitleChange(value: string): void {
    this.editTitle.set(value);
    this.hasUnsavedChanges.set(true);
    this.scheduleAutoSave();
  }

  onContentChange(value: string): void {
    this.editContent.set(value);
    this.hasUnsavedChanges.set(true);
    this.scheduleAutoSave();
  }

  onTagsChange(value: string): void {
    this.editTags.set(value);
    this.hasUnsavedChanges.set(true);
    this.scheduleAutoSave();
  }

  // ── Auto Save ──────────────────────────────────────────────────────────────

  private scheduleAutoSave(): void {
    const note = this.notesService.selectedNote();
    if (!note || this._syncingFromService) return;

    const updated: Note = {
      ...note,
      title:   this.editTitle().trim() || 'Untitled Note',
      content: this.editContent(),
      tags:    this.parseTags(this.editTags()),
      updatedAt: new Date(),
    };

    this.notesService.triggerAutoSave(updated);
  }

  // ── Manual Save ────────────────────────────────────────────────────────────

  async onManualSave(): Promise<void> {
    const note = this.notesService.selectedNote();
    if (!note) return;

    if (!this.editTitle().trim()) {
      this.snackBar.open('Title is required', 'OK', { duration: 3000 });
      return;
    }

    const updated: Note = {
      ...note,
      title:   this.editTitle().trim(),
      content: this.editContent(),
      tags:    this.parseTags(this.editTags()),
      updatedAt: new Date(),
    };

    await this.notesService.saveNote(updated);
    this.hasUnsavedChanges.set(false);
    this.snackBar.open('Note saved', undefined, { duration: 1500 });
    this.onClose(); // Redirects to the homepage (placeholder) state
  }

  // ── Delete ─────────────────────────────────────────────────────────────────

  onDeleteClick(): void {
    const note = this.notesService.selectedNote();
    if (!note) return;

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: { title: note.title || 'this note' },
      width: '380px',
      panelClass: 'confirm-dialog-panel',
    });

    ref.afterClosed().subscribe(async (confirmed: boolean) => {
      if (confirmed) {
        await this.notesService.deleteNote(note.id);
        this.snackBar.open('Note deleted', undefined, { duration: 2000 });
      }
    });
  }

  // ── Cancel & Close ─────────────────────────────────────────────────────────

  async onCancel(): Promise<void> {
    const note = this.notesService.selectedNote();
    if (!note) return;

    // Check if the note is a newly created one that wasn't typed into (remains empty/Untitled)
    const currentTitle = this.editTitle().trim();
    const currentContent = this.editContent().trim();
    const currentTags = this.editTags().trim();

    if (this.isNewNote && 
        (currentTitle === 'Untitled Note' || !currentTitle) && 
        !currentContent && 
        !currentTags) {
      // Clean up the empty auto-created note from IndexedDB
      await this.notesService.deleteNote(note.id);
      this.snackBar.open('New note cancelled', undefined, { duration: 1500 });
    } else {
      // Revert the note in DB to its original values
      const reverted: Note = {
        ...note,
        title: this.originalTitle,
        content: this.originalContent,
        tags: this.parseTags(this.originalTags),
        updatedAt: new Date()
      };
      await this.notesService.saveNote(reverted);
      this.snackBar.open('Changes discarded', undefined, { duration: 1500 });
    }

    this.onClose();
  }

  onClose(): void {
    // Deselect the note so the UI goes back to the placeholder state
    this.notesService.selectNote(null);
  }



  // ── Helpers ────────────────────────────────────────────────────────────────

  parseTags(raw: string): string[] {
    return raw
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);
  }

  get titleValid(): boolean {
    return this.editTitle().trim().length > 0;
  }

  get titleTooLong(): boolean {
    return this.editTitle().length > 100;
  }


}
