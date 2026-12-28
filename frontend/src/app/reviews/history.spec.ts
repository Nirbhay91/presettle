import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ReviewApi } from '../api/review-api';
import { Page, ReviewSummary } from '../api/review.models';
import { History } from './history';

describe('History', () => {
  const summary: ReviewSummary = {
    screeningId: 'a1',
    endToEndId: 'E2E-1',
    amount: 9500,
    currency: 'USD',
    debtorName: 'Alex Example',
    debtorAccount: 'USABA:500000001/100200300',
    creditorName: 'Sam Sample',
    creditorAccount: 'USABA:500000002/400500600',
    rules: ['NEW_PAYEE'],
    status: 'PENDING',
    screenedAt: '2026-12-21T10:00:00Z',
    decidedBy: null,
    decidedAt: null,
  };

  const pageOf = (total: number, page = 0): Page<ReviewSummary> => ({ items: [summary], total, page, size: 20 });

  function render(list: ReturnType<typeof vi.fn>) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: ReviewApi, useValue: { list } }] });
    const fixture = TestBed.createComponent(History);
    const text = () => {
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).textContent ?? '';
    };
    const pager = () => {
      const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.pager button')] as HTMLButtonElement[];
      return { previous: buttons[0], next: buttons[1] };
    };
    return { fixture, text, pager };
  }

  it('asks for the first page of twenty cases on load', () => {
    const list = vi.fn().mockReturnValue(of(pageOf(1)));
    const { text } = render(list);

    expect(list).toHaveBeenCalledWith({ q: '', status: undefined, page: 0, size: 20 });
    expect(text()).toContain('1 case(s)');
  });

  it('sends the search text and the status, and leaves an empty status out', () => {
    const list = vi.fn().mockReturnValue(of(pageOf(1)));
    const { fixture } = render(list);
    const component = fixture.componentInstance as unknown as {
      filters: { setValue(value: { q: string; status: string }): void };
      search(page: number): void;
    };

    component.filters.setValue({ q: 'E2E-1', status: 'APPROVED' });
    component.search(0);
    expect(list).toHaveBeenLastCalledWith({ q: 'E2E-1', status: 'APPROVED', page: 0, size: 20 });

    component.filters.setValue({ q: 'E2E-1', status: '' });
    component.search(0);
    expect(list).toHaveBeenLastCalledWith({ q: 'E2E-1', status: undefined, page: 0, size: 20 });
  });

  it('disables Previous on the first page and Next on the last', () => {
    const list = vi.fn().mockReturnValue(of(pageOf(45)));
    const { fixture, text, pager } = render(list);

    expect(text()).toContain('Page 1 of 3');
    expect(pager().previous.disabled).toBe(true);
    expect(pager().next.disabled).toBe(false);

    pager().next.click();
    fixture.detectChanges();
    expect(list).toHaveBeenLastCalledWith({ q: '', status: undefined, page: 1, size: 20 });

    list.mockReturnValue(of(pageOf(45, 2)));
    pager().next.click();
    fixture.detectChanges();

    expect(text()).toContain('Page 3 of 3');
    expect(pager().previous.disabled).toBe(false);
    expect(pager().next.disabled).toBe(true);
  });

  it('says so when the history cannot be loaded', () => {
    const list = vi.fn().mockReturnValue(throwError(() => new Error('down')));
    const { text } = render(list);

    expect(text()).toContain('Could not load the history.');
  });
});
