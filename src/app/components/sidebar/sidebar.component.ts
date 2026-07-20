import {
  Component,
  Input,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatChipsModule } from '@angular/material/chips';
import { MatSidenav } from '@angular/material/sidenav';
import { NotesService } from '../../services/notes.service';
import { Note } from '../../models/note.model';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    MatBadgeModule,
    MatChipsModule,
  ],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
  animations: [
    trigger('listAnimation', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateX(-16px)' }),
          stagger(40, [
            animate('200ms ease-out', style({ opacity: 1, transform: 'none' })),
          ]),
        ], { optional: true }),
      ]),
    ]),
  ],
})
export class SidebarComponent {
  /** Reference passed in from app component so sidebar can close on mobile tap */
  @Input() sidenav!: MatSidenav;

  constructor(public readonly notesService: NotesService) {}

  selectNote(note: Note): void {
    this.notesService.selectNote(note);
    // Close drawer on mobile after selection
    if (this.sidenav.mode === 'over') {
      this.sidenav.close();
    }
  }

  isSelected(note: Note): boolean {
    return this.notesService.selectedNote()?.id === note.id;
  }

  trackById(_: number, note: Note): number {
    return note.id;
  }

  formatDate(date: Date): string {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr  = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1)  return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24)  return `${diffHr}h ago`;
    if (diffDay < 7)  return `${diffDay}d ago`;

    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  getPreview(content: string): string {
    return content.trim().slice(0, 80) || 'No content yet…';
  }
}
