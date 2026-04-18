import { TestBed } from '@angular/core/testing';

import { SupaStorageService } from './supa-storage-service';

describe('SupaStorageService', () => {
  let service: SupaStorageService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SupaStorageService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
