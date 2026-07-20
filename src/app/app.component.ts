import { Component, OnInit, ChangeDetectionStrategy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { ToolbarComponent } from './components/toolbar/toolbar.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { NoteEditorComponent } from './components/note-editor/note-editor.component';
import { NotesService } from './services/notes.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatSidenavModule,
    MatButtonModule,
    MatIconModule,
    ToolbarComponent,
    SidebarComponent,
    NoteEditorComponent,
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  /** True when viewport matches a handset (mobile) breakpoint */
  readonly isHandset = toSignal(
    this.breakpointObserver.observe(Breakpoints.Handset).pipe(map(r => r.matches)),
    { initialValue: false }
  );

  constructor(
    public readonly notesService: NotesService,
    private readonly snackBar: MatSnackBar,
    private readonly breakpointObserver: BreakpointObserver,
  ) {
    // React to dark mode toggle — apply CSS class to body
    effect(() => {
      document.body.classList.toggle('dark-theme', this.notesService.isDarkMode());
    });
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.notesService.init();
    } catch (err) {
      this.snackBar.open('Failed to open database. Please refresh.', 'Close', {
        duration: 5000,
      });
      console.error('[AppComponent] DB init error:', err);
    }
  }
}
