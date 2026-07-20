import {
  Component,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

/**
 * SearchBarComponent — standalone, reusable search input.
 * Emits debounced query strings via the `queryChange` output.
 */
@Component({
  selector: 'app-search-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './search-bar.component.html',
  styleUrls: ['./search-bar.component.scss'],
})
export class SearchBarComponent {
  /** Emits the search query with 300ms debounce */
  @Output() queryChange = new EventEmitter<string>();

  readonly inputValue = signal<string>('');

  private readonly input$ = new Subject<string>();

  constructor() {
    this.input$
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(q => this.queryChange.emit(q));
  }

  onInput(value: string): void {
    this.inputValue.set(value);
    this.input$.next(value);
  }

  onClear(): void {
    this.inputValue.set('');
    this.input$.next('');
    this.queryChange.emit('');
  }
}
