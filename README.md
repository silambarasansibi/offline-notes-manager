# 📝 Offline Notes Manager

A production-quality, offline-first notes application built with **Angular 20** and **IndexedDB**. All data is stored locally — no backend, no server, no internet required.

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm start
# or
ng serve

# Visit http://localhost:4200
```

> **Requires**: Node.js 18+ and npm 9+

---

## 🏗️ Architecture

The application follows a clean, layered architecture:

```
┌─────────────────────────────────────────────────────┐
│                   UI Components                      │
│  ToolbarComponent  SidebarComponent  NoteEditor      │
│                ConfirmDialogComponent                │
└────────────────────┬────────────────────────────────┘
                     │ uses
┌────────────────────▼────────────────────────────────┐
│                  NotesService                        │
│   • Business logic     • Angular Signals state       │
│   • Auto-save pipeline • Search/Sort filtering       │
│   • Export JSON        • Dark mode toggle            │
└────────────────────┬────────────────────────────────┘
                     │ delegates DB ops
┌────────────────────▼────────────────────────────────┐
│               IndexedDbService                       │
│   • openDB / schema migration                        │
│   • addNote / updateNote / deleteNote                │
│   • getAllNotes / getNoteById / searchNotes           │
└─────────────────────────────────────────────────────┘
              │
              ▼
     Browser IndexedDB (OfflineNotesDB)
```

### Design Principles
- **Separation of concerns**: `IndexedDbService` handles only raw IDB operations; `NotesService` handles all business logic.
- **Reactive state via Signals**: All UI state (notes list, selected note, search, sort, dark mode) is managed with Angular 20 Signals.
- **Standalone Components**: Every component is standalone — no NgModules.
- **OnPush change detection**: All components use `ChangeDetectionStrategy.OnPush` for optimal performance.

---

## 🗄️ IndexedDB Design

| Property        | Value            |
|-----------------|------------------|
| Database name   | `OfflineNotesDB` |
| Version         | `1`              |
| Object store    | `notes`          |
| Primary key     | `id` (auto-increment) |

### Indexes

| Index name    | Field       | Unique |
|---------------|-------------|--------|
| `by-title`    | `title`     | No     |
| `by-updatedAt`| `updatedAt` | No     |
| `by-createdAt`| `createdAt` | No     |

The `idb` npm package provides a type-safe, promise-based wrapper around the native IndexedDB API. The database schema is typed via `DBSchema` for compile-time correctness.

---

## 📁 Folder Structure

```
src/
├── app/
│   ├── components/
│   │   ├── toolbar/              # App bar with search, sort, actions
│   │   ├── sidebar/              # Notes list with animations
│   │   └── note-editor/          # Title/content/tags editor
│   ├── services/
│   │   ├── indexeddb.service.ts  # Low-level IDB operations
│   │   └── notes.service.ts      # Business logic + signal state
│   ├── models/
│   │   └── note.model.ts         # Note interface + DTOs + sort types
│   ├── shared/
│   │   └── confirm-dialog/       # Reusable delete confirmation
│   ├── app.component.*           # Root shell + responsive layout
│   └── app.config.ts             # Angular providers config
└── styles.scss                   # Global styles + CSS variables
```

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Create Note** | Auto-titled "Untitled Note" with instant IndexedDB insert |
| **Edit Note** | Live editing of title, content, and comma-separated tags |
| **Delete Note** | Hard delete with confirmation dialog |
| **Sidebar** | Shows all notes with title, content preview, tags, and relative time |
| **Search** | Real-time search across title, content, and tags with 300ms debounce |
| **Sorting** | Three options: Created (Newest), Created (Oldest), Last Modified |
| **Auto Save** | Saves 1000ms after the last keystroke using RxJS `debounceTime` |
| **Dark Mode** | Toggle via toolbar button; persists for the session |
| **Export JSON** | Downloads all notes as `notes-backup.json` |
| **Empty State** | Friendly prompt when no notes exist |
| **Confirmation Dialog** | Prevents accidental deletion |
| **Responsive** | Collapsible drawer on mobile; side-by-side on desktop |
| **Validation** | Title required, max 100 chars; visual feedback |
| **Animations** | Stagger-in list, fade-in editor, spin for saving icon |

---

## 🔍 How Search Works

1. User types in the search box in the toolbar.
2. Input events are piped through an RxJS `Subject` with `debounceTime(300ms)`.
3. After 300ms of inactivity, the query is forwarded to `NotesService.updateSearch()`.
4. The `filteredNotes` computed signal re-evaluates automatically, filtering the in-memory notes array across `title`, `content`, and `tags`.
5. No button click needed — it's fully reactive.

---

## 💾 How Auto Save Works

1. Every keystroke in the editor calls `triggerAutoSave(note)`.
2. The method emits the current note into an `autoSave$` Subject.
3. `debounceTime(1000)` waits for 1 second of typing inactivity.
4. The debounced note is saved to IndexedDB via `IndexedDbService.updateNote()`.
5. The auto-save status indicator shows: **Saving…** → **Saved** → *(idle after 2s)*.

---

## 📤 How Export Works

1. User clicks the **Export** button in the toolbar.
2. `NotesService.exportToJson()` serializes the current in-memory notes array to a JSON string.
3. A `Blob` is created and a temporary `<a>` element downloads it as `notes-backup.json`.
4. The object URL is immediately revoked to free memory.

---

## 🛠️ Technology Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Angular | 20 | Framework (Standalone + Signals) |
| TypeScript | 5.8 | Static typing |
| Angular Material | 20 | UI component library |
| Angular CDK | 20 | Layout, breakpoints |
| idb | 8.x | Typed IndexedDB wrapper |
| RxJS | 7.8 | Reactive streams (debounce) |
| SCSS | — | Styling with CSS custom properties |

---

## 🎨 Design

- **Color Palette**: Material Design 3 purple-based palette (`#6750a4`)
- **Typography**: Inter + Roboto via Google Fonts
- **Animations**: Stagger list, fade-in, spin, slide-in
- **Dark Mode**: CSS custom properties that flip on `.dark-theme` class
- **Responsive**: `BreakpointObserver` drives sidenav mode; media queries hide non-essential toolbar elements

---

## 📋 Note Interface

```typescript
interface Note {
  id: number;        // Auto-generated by IndexedDB
  title: string;     // Max 100 characters, required
  content: string;   // Full note body
  tags: string[];    // Parsed from comma-separated input
  createdAt: Date;   // Set once on creation
  updatedAt: Date;   // Updated on every save
}
```

---

## 🧪 Running Tests

```bash
npm test
```

---

## 📦 Building for Production

```bash
npm run build
# Output: dist/offline-notes-manager/
```

---

*Built with ❤️ using Angular 20, IndexedDB, and Angular Material*
