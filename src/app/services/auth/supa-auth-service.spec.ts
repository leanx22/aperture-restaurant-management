import { TestBed } from '@angular/core/testing';

import { SupaAuthService } from './supa-auth-service';

describe('SupaAuthService', () => {
  let service: SupaAuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SupaAuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
