import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { map, tap } from 'rxjs';

/**
 * Reactive form demo: Angular forms expose streams (valueChanges, statusChanges, per-control valueChanges).
 * Submit uses a simple handler (console.log); streams below cover valueChanges / statusChanges over time.
 */
@Component({
  selector: 'app-simple-form-demo',
  imports: [ReactiveFormsModule],
  templateUrl: './simple-form-demo.component.html',
  styleUrl: './simple-form-demo.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimpleFormDemoComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly demoForm = new FormGroup({
    topic: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    note: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    // Forms in Angular are streams of values over time — subscribe to those streams to react as the user types.

    // valueChanges emits on every user input (whole form value object).
    this.demoForm.valueChanges
      .pipe(
        tap((value) => console.log('[form valueChanges]', value)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();

    // statusChanges emits when form validity changes (e.g. required filled, empty, etc.).
    this.demoForm.statusChanges
      .pipe(
        map((status) => status === 'VALID'),
        tap((isValid) => console.log('[form statusChanges] isValid:', isValid)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();

    // Single field: topic also exposes valueChanges — handy for search-as-you-type, chips, etc.
    this.demoForm.get('topic')!.valueChanges
      .pipe(
        tap((value) => console.log('[topic valueChanges]', value)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  onSubmit(): void {
    if (this.demoForm.invalid) {
      this.demoForm.markAllAsTouched();
      return;
    }
    console.log('[submit]', this.demoForm.getRawValue());
  }
}
