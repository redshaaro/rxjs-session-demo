import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';

import { JSON_PLACEHOLDER_API_BASE } from '../../core/jsonplaceholder-api';
import { User } from '../../models/jsonplaceholder.types';

/*
 * ------------------------------------------------------------------------------------------------
 * Without Observables — roughly what you’d hand-write with fetch + timers (for teaching only).
 * This is NOT used at runtime; it shows why RxJS bundles these concerns into operators.
 *
 *   let debounceTimer: ReturnType<typeof setTimeout> | null = null;
 *   let abortController: AbortController | null = null;
 *
 *   searchInput.addEventListener('input', () => {
 *     if (debounceTimer !== null) clearTimeout(debounceTimer);
 *
 *     debounceTimer = setTimeout(async () => {
 *       const text = searchInput.value;
 *       // distinctUntilChanged idea: compare to last sent value and skip duplicate requests
 *       // if (text === lastRequestedText) return;
 *       // lastRequestedText = text;
 *
 *       if (abortController !== null) abortController.abort(); // cancel in-flight request (race)
 *       abortController = new AbortController();
 *
 *       try {
 *         setLoading(true);
 *         const res = await fetch(usersUrl, { signal: abortController.signal });
 *         if (!res.ok) throw new Error(res.statusText);
 *         const users: User[] = await res.json();
 *         // filter users by text locally (JSONPlaceholder has no real search query param)
 *         renderList(filterUsers(users, text));
 *       } catch (e: unknown) {
 *         if (e instanceof DOMException && e.name === 'AbortError') return; // expected when cancelled
 *         showError(e);
 *       } finally {
 *         setLoading(false);
 *       }
 *     }, 300); // debounceTime(300) — wait until typing pauses
 *   });
 *
 * RxJS maps to: debounceTime → distinctUntilChanged → switchMap (unsubscribe = abort) → map (shape data).
 * ------------------------------------------------------------------------------------------------
 */

/**
 * Live search: each (debounced, deduped) keystroke starts an HTTP call; switchMap cancels the previous one
 * so an older response cannot overwrite a newer search (no race). JSONPlaceholder returns all users each time;
 * we filter in memory — a real API would put `q` in the URL instead.
 */
@Component({
  selector: 'app-user-search-demo',
  imports: [ReactiveFormsModule],
  templateUrl: './user-search-demo.component.html',
  styleUrl: './user-search-demo.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserSearchDemoComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchControl = new FormControl<string>('', { nonNullable: true });

  readonly filteredUsers = signal<User[]>([]);
  readonly isLoadingUsers = signal(false);
  readonly usersError = signal<string | null>(null);

  private readonly usersUrl = `${JSON_PLACEHOLDER_API_BASE}/users`;

  ngOnInit(): void {
    this.searchControl.valueChanges
      .pipe(
        // startWith: run the same pipeline once up front so the list loads before the first keystroke.
        startWith(this.searchControl.value),

        // debounceTime: wait until the user pauses typing (here 300 ms) before doing work.
        // Roughly like clearTimeout + setTimeout on every input event.
        debounceTime(300),

        // distinctUntilChanged: if the text is the same as last time, skip the next steps (no duplicate requests).
        distinctUntilChanged(),

        // tap: side effect only — here we flip loading UI before each new HTTP round-trip.
        tap(() => {
          this.isLoadingUsers.set(true);
          this.usersError.set(null);
        }),

        // switchMap: for each search text, start an HTTP request. If a new text arrives before the old
        // request finishes, the old inner Observable is unsubscribed — Angular aborts that request, so
        // a slow response cannot overwrite a newer search (fixes race conditions).
        switchMap((raw) =>
          this.http.get<User[]>(this.usersUrl).pipe(
            // map: turn the HTTP JSON into the list shape we render (here: optional client-side filter).
            map((users) => {
              const q = (raw ?? '').trim().toLowerCase();
              if (!q) return users;
              return users.filter(
                (u) =>
                  u.name.toLowerCase().includes(q) ||
                  u.username.toLowerCase().includes(q) ||
                  u.email.toLowerCase().includes(q),
              );
            }),
            // catchError: turn a failed request into a safe value so the stream keeps working.
            catchError((err: Error) => {
              this.usersError.set(err?.message ?? 'Request failed');
              return of([] as User[]);
            }),
            // finalize: always runs when each inner request completes or errors — hide loading for that round-trip.
            finalize(() => this.isLoadingUsers.set(false)),
          ),
        ),

        // takeUntilDestroyed: auto-unsubscribe when the component is destroyed (no memory leaks).
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((users) => this.filteredUsers.set(users));
  }
}
