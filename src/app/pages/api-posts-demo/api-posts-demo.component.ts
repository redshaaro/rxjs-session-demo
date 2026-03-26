import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of } from 'rxjs';

import { JSON_PLACEHOLDER_API_BASE } from '../../core/jsonplaceholder-api';
import { Post } from '../../models/jsonplaceholder.types';

/** Loads posts on navigation using HttpClient + RxJS operators (catchError, finalize, takeUntilDestroyed). */
@Component({
  selector: 'app-api-posts-demo',
  templateUrl: './api-posts-demo.component.html',
  styleUrl: './api-posts-demo.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApiPostsDemoComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly posts = signal<Post[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private readonly postsUrl = `${JSON_PLACEHOLDER_API_BASE}/posts?_limit=12`;

  ngOnInit(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.posts.set([]);

    this.http
      .get<Post[]>(this.postsUrl)
      .pipe(
        catchError((err: Error) => {
          this.errorMessage.set(err?.message ?? 'Request failed');
          return of([] as Post[]);
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rows) => this.posts.set(rows));
  }
}
