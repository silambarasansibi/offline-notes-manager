import {
  Component,
  ChangeDetectionStrategy,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { NotesService } from '../../services/notes.service';
import { SORT_OPTIONS, SortOption } from '../../models/note.model';
import { SearchBarComponent } from '../search-bar/search-bar.component';

@Component({
  selector: 'app-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatSelectModule,
    MatFormFieldModule,
    MatSnackBarModule,
    SearchBarComponent,
  ],
  templateUrl: './toolbar.component.html',
  styleUrls: ['./toolbar.component.scss'],
})
export class ToolbarComponent {
  readonly sortOptions = SORT_OPTIONS;

  /** Tracks the current sort selection for the dropdown */
  readonly currentSort = signal<SortOption>('createdDesc');

  constructor(
    public readonly notesService: NotesService,
    private readonly snackBar: MatSnackBar,
  ) {}

  onSortChange(sort: SortOption): void {
    this.currentSort.set(sort);
    this.notesService.updateSort(sort);
  }

  async onAddNote(): Promise<void> {
    await this.notesService.createNote();
    this.snackBar.open('New note created', undefined, { duration: 2000 });
  }

  onToggleDarkMode(): void {
    this.notesService.toggleDarkMode();
  }

  onExport(): void {
    const count = this.notesService.notes().length;
    if (count === 0) {
      this.snackBar.open('No notes to export', undefined, { duration: 2500 });
      return;
    }
    this.notesService.exportToJson();
    this.snackBar.open(`Exported ${count} notes to notes-backup.json`, undefined, {
      duration: 3000,
    });
  }
}
