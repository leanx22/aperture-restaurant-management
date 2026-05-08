import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AnonLoginPage } from './anon-login.page';

describe('AnonLoginPage', () => {
  let component: AnonLoginPage;
  let fixture: ComponentFixture<AnonLoginPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AnonLoginPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
