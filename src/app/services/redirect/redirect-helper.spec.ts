import { TestBed } from '@angular/core/testing';

import { RedirectHelper } from './redirect-helper';

describe('RedirectHelper', () => {
  let service: RedirectHelper;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RedirectHelper);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
