import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';

import {
  resetSupaAuthClientForTests,
  setCreateSupabaseClientForTests,
  SupaAuthService,
} from './supa-auth-service';

describe('SupaAuthService', () => {
  let service: SupaAuthService;
  const originalEnvironment = { ...environment };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    resetSupaAuthClientForTests();
    Object.assign(environment, originalEnvironment);
    service = TestBed.inject(SupaAuthService);
  });

  afterEach(() => {
    resetSupaAuthClientForTests();
    Object.assign(environment, originalEnvironment);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should reject auth calls when supabase config is missing', async () => {
    environment.supabaseUrl = '';
    environment.supabaseAnonKey = '';

    await expectAsync(service.getSession()).toBeRejectedWithError(
      'Supabase no esta configurado. Revisá src/environments/environment*.ts'
    );
  });

  it('should reuse the same client instance across auth calls', async () => {
    environment.supabaseUrl = 'https://example.supabase.co';
    environment.supabaseAnonKey = 'anon-key';

    const fakeClient = {
      auth: {
        signInWithPassword: jasmine.createSpy().and.resolveTo({ data: {}, error: null }),
        signOut: jasmine.createSpy().and.resolveTo({ error: null }),
      },
    };
    const createClientSpy = jasmine.createSpy().and.returnValue(fakeClient as never);

    setCreateSupabaseClientForTests(createClientSpy as never);

    await service.login('test@example.com', '1234');
    await service.logOut();

    expect(createClientSpy).toHaveBeenCalledTimes(1);
    expect(fakeClient.auth.signInWithPassword).toHaveBeenCalledTimes(1);
    expect(fakeClient.auth.signOut).toHaveBeenCalledTimes(1);
  });

  it('should propagate sign in errors from supabase', async () => {
    environment.supabaseUrl = 'https://example.supabase.co';
    environment.supabaseAnonKey = 'anon-key';

    const authError = new Error('auth exploded');
    const fakeClient = {
      auth: {
        signInWithPassword: jasmine.createSpy().and.rejectWith(authError),
      },
    };

    setCreateSupabaseClientForTests(jasmine.createSpy().and.returnValue(fakeClient as never) as never);

    await expectAsync(service.login('test@example.com', '1234')).toBeRejectedWith(authError);
  });
});
